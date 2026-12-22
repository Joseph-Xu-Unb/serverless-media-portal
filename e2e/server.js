// The real back-end handlers behind a local web server, with AWS replaced by backend/test/fake-aws.js.
// Also serves the built front end.
const fs = require("fs");
const os = require("os");
const http = require("http");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const BUILD = path.join(ROOT, "frontend", "build");
const fake = require(path.join(ROOT, "backend/test/fake-aws"));

const SITE = "http://localhost:3000";
process.env.frontendUrl = SITE;
process.env.ffmpegPath = String(spawnSync("which", ["ffmpeg"]).stdout).trim();
process.env.ffprobePath = String(spawnSync("which", ["ffprobe"]).stdout).trim();

const handler = name => require(path.join(ROOT, "backend/src/handlers", name));
const videos = handler("videos");
const users = handler("users");
const tags = handler("tags");
const open = handler("public");
const misc = handler("misc");
const auth = handler("authorization");

const errors = [];

// S3: browser uploads come to this server, and stored files keep their contents
fake.sdk.S3.prototype.createPresignedPost = (params, callback) =>
	callback(null, { url: `${SITE}/s3/${params.Bucket}`, fields: { ...params.Fields } });
fake.sdk.S3.prototype.putObject = params => ({
	promise: async () => {
		const chunks = [];
		if (Buffer.isBuffer(params.Body)) {
			chunks.push(params.Body);
		} else {
			for await (const chunk of params.Body) chunks.push(chunk);
		}
		const body = Buffer.concat(chunks);
		fake.state.objects[`${params.Bucket}/${params.Key}`] = { size: body.length, body };
	}
});

// MediaConvert: ffmpeg does the work, then the "job finished" event is delivered.
// VP9 is used because the test browser cannot play H.264.
fake.sdk.MediaConvert.prototype.createJob = params => ({
	promise: async () => {
		const input = params.Settings.Inputs[0].FileInput.replace("s3://", "");
		const { videoHash, mode } = params.UserMetadata;
		setTimeout(async () => {
			try {
				const directory = fs.mkdtempSync(path.join(os.tmpdir(), "job-"));
				const source = path.join(directory, "in");
				const output = path.join(directory, "out.mp4");
				fs.writeFileSync(source, fake.state.objects[input].body);
				const res = spawnSync(process.env.ffmpegPath, ["-i", source, "-c:v", "libvpx-vp9", "-deadline", "realtime", "-c:a", "libopus", output]);
				if (res.status !== 0) throw new Error(String(res.stderr).slice(-400));
				const name = mode === "backfill" ? `${videoHash}-720.mp4` : `${videoHash}.mp4`;
				fake.state.objects[`video-bucket/${name}`] = { size: fs.statSync(output).size, body: fs.readFileSync(output) };
				await misc.onVideoConverted({ detail: { status: "COMPLETE", userMetadata: { videoHash, mode }, outputGroupDetails: [{ outputDetails: [{ durationInMs: 4000 }] }] } });
			} catch (e) {
				errors.push(`conversion: ${e.message}`);
			}
		}, 1500);
	}
});

// The routes and authorizers from serverless.yml
const routes = {};
const add = (module, authorizer, names) => names.split(" ").forEach(name => { routes[name] = { run: module[name], authorizer }; });
add(videos, "authorizeUser", "listAllVideosForUser getVideo listRandomVideos addViewToVideo editVideo deleteVideo createUpload addVideo getCommentsForVideo addCommentToVideo deleteCommentFromVideo reportVideo setCover toggleLike setVisibility");
add(videos, "authorizeAdmin", "listModeration moderateVideo");
add(users, "authorizeAdmin", "listUsers addUser editUser deleteUser setUserStatus");
add(users, "authorizeUser", "sendVerificationEmail getMe getProfile createPhotoUpload updateProfile upgradeLogin");
add(tags, "authorizeAdmin", "listAllTags addTag deleteTag");
add(tags, "authorizeUser", "isUserAnAdmin");
add(misc, "authorizeUser", "handshake");
add(misc, null, "shareVideo");
add(open, null, "verifyEmail getPublicProfile getSharedVideo loginWithEmail register listPublicVideos");
routes.share = routes.shareVideo;

const authorize = (name, event) => new Promise(resolve => {
	auth[name](event, {}, () => resolve(null)).then(policy => policy && resolve(policy));
});

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET,POST,OPTIONS" };
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json" };

const serve = async (req, res, body) => {
	const url = new URL(req.url, SITE);
	if (req.method === "OPTIONS") {
		res.writeHead(204, CORS);
		return res.end();
	}

	if (url.pathname.startsWith("/s3/")) {
		const form = await new Response(body, { headers: { "content-type": req.headers["content-type"] } }).formData();
		const file = Buffer.from(await form.get("file").arrayBuffer());
		fake.state.objects[`${url.pathname.slice(4)}/${form.get("key")}`] = { size: file.length, body: file };
		res.writeHead(204, CORS);
		return res.end();
	}

	if (url.pathname.startsWith("/dev/")) {
		const route = routes[url.pathname.slice(5)];
		if (!route || !route.run) {
			errors.push(`no route ${url.pathname}`);
			res.writeHead(404, CORS);
			return res.end("{}");
		}
		const event = {
			headers: { Authorization: req.headers.authorization },
			methodArn: "arn:test",
			requestContext: { identity: { sourceIp: "10.0.0.1" } },
			queryStringParameters: Object.fromEntries(url.searchParams),
			body: body.length ? String(body) : null
		};
		if (route.authorizer) {
			const policy = await authorize(route.authorizer, event);
			if (!policy) {
				res.writeHead(401, CORS);
				return res.end(JSON.stringify({ message: "Unauthorized" }));
			}
			event.requestContext.authorizer = policy.context;
		}
		const out = await route.run(event);
		res.writeHead(out.statusCode, { ...CORS, ...out.headers });
		return res.end(out.body);
	}

	let file = path.join(BUILD, path.normalize(decodeURIComponent(url.pathname)));
	if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
		file = path.join(BUILD, "index.html");
	}
	res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
	res.end(fs.readFileSync(file));
};

const start = () => new Promise(resolve => {
	const server = http.createServer((req, res) => {
		const chunks = [];
		req.on("data", x => chunks.push(x));
		req.on("end", () => serve(req, res, Buffer.concat(chunks)).catch(e => {
			errors.push(`${req.url}: ${e.stack}`);
			res.writeHead(500, CORS);
			res.end("{}");
		}));
	});
	server.listen(3000, () => resolve(server));
});

module.exports = { fake, start, errors, SITE };
