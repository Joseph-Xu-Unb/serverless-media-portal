const makeThumbnail = require("../application/misc/thumbnail-generation/make-thumbnail");
const runAfterDeploy = require("../use-cases/misc/run-after-deploy");
const ResponseFactory = require("../utility/factories/ResponseFactory");
const getVideo = require("../use-cases/videos/get-video");
const { extractQueryStringParam } = require("../utility/request-helpers");
const { PUBLIC_TAG } = require("../utility/public-views");

const FRONTEND_URL = "https://d1fcubabl0rkm4.cloudfront.net";

const escapeHtml = (str = "") =>
	String(str)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");

module.exports.shareVideo = async event => {
	try {
		const videoHash = extractQueryStringParam(event, "videoHash");
		// Only public videos get a preview; others fail here and are just redirected
		const video = await getVideo(videoHash, { Tags: [PUBLIC_TAG] });
		const title = escapeHtml(video.Title || "Watch Video");
		const description = escapeHtml(video.Description || "Watch this video on Family Media & Vlog Portal");
		const imageUrl = video.ThumbnailName
			? `https://${process.env.imageCloudfrontDomain}/${video.ThumbnailName}`
			: `${FRONTEND_URL}/logo512.png`;
		const watchUrl = `${FRONTEND_URL}/v/${videoHash}`;

		const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <meta property="og:type" content="video.other" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${imageUrl}" />
  <meta property="og:url" content="${watchUrl}" />
  <meta http-equiv="refresh" content="0;url=${watchUrl}" />
  <script>window.location.replace(${JSON.stringify(watchUrl)});</script>
</head>
<body>
  <p>Redirecting to <a href="${watchUrl}">${title}</a>...</p>
</body>
</html>`;

		return {
			statusCode: 200,
			headers: {
				"Content-Type": "text/html; charset=utf-8",
				"Cache-Control": "public, max-age=60"
			},
			body: html
		};
	} catch (e) {
		const hash = extractQueryStringParam(event, "videoHash");

		return {
			statusCode: 302,
			headers: { Location: hash ? `${FRONTEND_URL}/v/${encodeURIComponent(hash)}` : FRONTEND_URL },
			body: ""
		};
	}
};

module.exports.handshake = async () => {
	return ResponseFactory.getSuccessResponse();
};

module.exports.thumbnailMaker = async event => {
	await makeThumbnail(event);
};

module.exports.runAfterDeploy = async event => {
	await runAfterDeploy();

	return {
		Message: "Below are the 3 properties you'll need to add to the frontend's .env file:",
		ImageCloudfrontDomain: process.env.imageCloudfrontDomain,
		VideoCloudfrontDomain: process.env.videoCloudfrontDomain,
		ApiGatewayUrl: process.env.apiGatewayUrl
	};
};
