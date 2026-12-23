const finishConversion = require("../use-cases/videos/finish-conversion");
const convertVideoFfmpeg = require("../use-cases/videos/convert-video-ffmpeg");
const convertExistingVideos = require("../use-cases/videos/convert-existing-videos");
const runAfterDeploy = require("../use-cases/misc/run-after-deploy");
const ResponseFactory = require("../utility/factories/ResponseFactory");
const getVideo = require("../application/videos/get-video");
const { extractQueryStringParam } = require("../utility/request-helpers");
const { canOpenByLink } = require("../utility/access");
const { getMedia } = require("../utility/media-links");

const FRONTEND_URL = process.env.frontendUrl;
// Chat apps may fetch the preview cover some time after the link is forwarded
const PREVIEW_LIFETIME_SECONDS = 7 * 24 * 60 * 60;

const escapeHtml = (str = "") =>
	String(str)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");

module.exports.shareVideo = async event => {
	try {
		const videoHash = extractQueryStringParam(event, "videoHash");
		// Private videos get no preview; they fail here and are just redirected
		const video = await getVideo(videoHash);
		if (!video || !canOpenByLink(video)) {
			throw new Error("No preview for this video");
		}
		const title = escapeHtml(video.Title || "Watch Video");
		const description = escapeHtml(video.Description || "点击观看视频");
		const imageUrl = escapeHtml(video.ThumbnailName
			? (await getMedia()).imageUrl(video.ThumbnailName, PREVIEW_LIFETIME_SECONDS)
			: `${FRONTEND_URL}/logo512.png`);
		const watchUrl = `${FRONTEND_URL}/v/${videoHash}`;
		const shareUrl = escapeHtml(`${process.env.apiGatewayUrl}share?videoHash=${encodeURIComponent(videoHash)}`);

		const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <meta itemprop="name" content="${title}" />
  <meta itemprop="description" content="${description}" />
  <meta itemprop="image" content="${imageUrl}" />
  <meta property="og:type" content="video.other" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${imageUrl}" />
  <meta property="og:image:secure_url" content="${imageUrl}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:url" content="${shareUrl}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${imageUrl}" />
  <script>window.location.replace(${JSON.stringify(watchUrl)});</script>
</head>
<body style="margin:0;background:#000;color:#fff;font-family:sans-serif;">
  <div style="position:absolute;left:-9999px;top:-9999px;width:360px;height:360px;overflow:hidden;">
    <img src="${imageUrl}" width="360" height="360" alt="${title}" />
  </div>
  <noscript>
    <p style="padding:24px;text-align:center;"><a href="${escapeHtml(watchUrl)}" style="color:#fff;">点击观看：${title}</a></p>
  </noscript>
</body>
</html>`;

		return {
			statusCode: 200,
			headers: {
				"Content-Type": "text/html; charset=utf-8",
				"Cache-Control": "public, max-age=300"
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

module.exports.onVideoConverted = async event => {
	await finishConversion(event.detail);
};

module.exports.convertVideo = async event => {
	await convertVideoFfmpeg(event);
};

module.exports.convertExistingVideos = async event => convertExistingVideos(event);

module.exports.runAfterDeploy = async event => {
	await runAfterDeploy();

	return {
		Message: "Below are the 3 properties you'll need to add to the frontend's .env file:",
		ImageCloudfrontDomain: process.env.imageCloudfrontDomain,
		VideoCloudfrontDomain: process.env.videoCloudfrontDomain,
		ApiGatewayUrl: process.env.apiGatewayUrl
	};
};
