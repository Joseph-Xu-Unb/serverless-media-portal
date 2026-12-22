const changeVideo = require("../../application/videos/change-video");
const getVideo = require("../../application/videos/get-video");
const makeThumbnail = require("../../application/misc/thumbnail-generation/make-thumbnail");

const getDurationSeconds = detail => {
	const output = ((detail.outputGroupDetails || [])[0] || {}).outputDetails || [];
	const milliseconds = (output[0] || {}).durationInMs;

	return milliseconds ? Math.max(1, Math.round(milliseconds / 1000)) : undefined;
};

// Handles MediaConvert's "job finished" event, which can arrive more than once
module.exports = async detail => {
	const { videoHash, mode } = detail.userMetadata || {};
	const isBackfill = mode === "backfill";
	const video = videoHash && await getVideo(videoHash);
	const baseName = isBackfill ? `${videoHash}-720` : videoHash;
	const fileName = `${baseName}.mp4`;
	const isDone = x => (isBackfill ? x.VideoFileName === fileName : x.Status === "ready");

	// Deleted while it was converting, or already dealt with
	if (!video || isDone(video)) {
		return;
	}

	if (detail.status !== "COMPLETE") {
		// An old video keeps playing its original file if converting it fails
		await changeVideo(videoHash, () => (isBackfill ? { ConvertRequestedOn: undefined } : { Status: "failed" }));
		return;
	}

	const covers = await makeThumbnail(fileName, baseName);

	await changeVideo(videoHash, latest => (isDone(latest) ? null : {
		OriginalFileName: isBackfill ? latest.VideoFileName : latest.OriginalFileName,
		VideoFileName: fileName,
		// An old video keeps the cover its owner chose
		ThumbnailName: isBackfill ? latest.ThumbnailName : covers[0] || latest.ThumbnailName,
		Duration: getDurationSeconds(detail) || latest.Duration || 1,
		Status: "ready"
	}));
};
