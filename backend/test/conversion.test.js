const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { fake, hash, body, event, addVideo } = require("./helpers");
const videos = require("../src/handlers/videos");
const open = require("../src/handlers/public");
const misc = require("../src/handlers/misc");

const which = name => String(spawnSync("which", [name]).stdout).trim();
const ffmpeg = which("ffmpeg");
const admin = { UserHash: hash("a"), UserId: "admin1", DisplayName: "Owner", Tags: ["Admin"] };

const startUpload = async (fileName = "IMG_0001.MOV") => {
	const res = body(await videos.createUpload(event({ user: admin, data: { formData: { fileName } } })));
	fake.state.objects[`upload-bucket/${res.uploadKey}`] = { size: 100 };
	return res;
};
const save = uploadKey => videos.addVideo(event({
	user: admin,
	data: { formData: { uploadKey, Title: "Trip", VideoDate: "2026-02-02", Tags: [], Visibility: "public" } }
}));
const jobs = () => fake.state.calls.filter(x => x[0] === "createJob").map(x => x[1]);
const publicFeed = async () => body(await open.listPublicVideos(event())).videos;
const finished = (videoHash, status = "COMPLETE", mode = "new") => misc.onVideoConverted({
	detail: {
		status,
		userMetadata: { videoHash, mode },
		outputGroupDetails: [{ outputDetails: [{ durationInMs: 4200 }] }]
	}
});

// A short upright clip, as the converted file would be
const putConvertedFile = name => {
	const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "clip-")), "clip.mp4");
	spawnSync(ffmpeg, ["-f", "lavfi", "-i", "testsrc=size=720x1280:rate=10:duration=4", "-pix_fmt", "yuv420p", file]);
	fake.state.objects[`video-bucket/${name}`] = { size: 1, body: fs.readFileSync(file) };
};

test("uploads never share a name and only video types are accepted", async () => {
	fake.reset();
	const first = await startUpload();
	const second = await startUpload();

	assert.notStrictEqual(first.uploadKey, second.uploadKey);
	assert.match(first.uploadKey, /^uploads\/admin1\/[A-Za-z0-9]{11}\.mov$/);
	const refused = await videos.createUpload(event({ user: admin, data: { formData: { fileName: "x.exe" } } }));
	assert.strictEqual(body(refused).success, false);
});

test("a video is hidden while converting and appears when ready", async t => {
	if (!ffmpeg) {
		return t.skip("ffmpeg not installed");
	}
	process.env.ffmpegPath = ffmpeg;
	process.env.ffprobePath = which("ffprobe");
	fake.reset();

	const { uploadKey } = await startUpload();
	const { VideoHash } = body(await save(uploadKey));
	await save(uploadKey);

	assert.strictEqual(jobs().length, 1, "saving twice starts one job");
	assert.strictEqual(jobs()[0].Settings.Inputs[0].FileInput, `s3://upload-bucket/${uploadKey}`);
	assert.strictEqual(jobs()[0].UserMetadata.app, "test-stage");
	assert.strictEqual((await publicFeed()).length, 0);

	putConvertedFile(`${VideoHash}.mp4`);
	await finished(VideoHash);

	const [video] = await publicFeed();
	assert.strictEqual(video.VideoHash, VideoHash);
	assert.strictEqual(video.Duration, 4);
	for (const x of [0, 1, 2]) {
		assert.ok(fake.state.objects[`image-bucket/${VideoHash}-${x}.jpg`], `cover ${x}`);
	}
});

test("a failed conversion is marked and stays hidden", async () => {
	fake.reset();
	const { uploadKey } = await startUpload();
	const { VideoHash } = body(await save(uploadKey));
	await finished(VideoHash, "ERROR");

	assert.strictEqual(fake.table("videos").get(VideoHash).Status, "failed");
	assert.strictEqual((await publicFeed()).length, 0);
});

test("saving is refused if the file never arrived", async () => {
	fake.reset();
	assert.strictEqual(body(await save("uploads/admin1/abcdefghijk.mp4")).success, false);
	assert.strictEqual(body(await save("../secrets")).success, false);
	assert.strictEqual(jobs().length, 0);
});

test("older videos are converted once and keep playing if that fails", async () => {
	fake.reset();
	addVideo({ VideoHash: "old00000000", VideoFileName: "holiday.mp4", Visibility: "public" });
	await misc.convertExistingVideos({});
	await misc.convertExistingVideos({});

	assert.strictEqual(jobs().length, 1);
	await finished("old00000000", "ERROR", "backfill");
	assert.strictEqual((await publicFeed()).length, 1);
	assert.strictEqual(fake.table("videos").get("old00000000").VideoFileName, "holiday.mp4");
});
