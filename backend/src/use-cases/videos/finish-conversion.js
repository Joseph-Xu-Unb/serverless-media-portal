const addVideo = require("../../application/videos/add-video");
const getVideo = require("../../application/videos/get-video");
const VideoModel = require("../../persistence/entity-models/VideoModel");
const makeThumbnail = require("../../application/misc/thumbnail-generation/make-thumbnail");

const getDurationSeconds = detail => {
	const output = ((detail.outputGroupDetails || [])[0] || {}).outputDetails || [];
	const milliseconds = (output[0] || {}).durationInMs;

	return milliseconds ? Math.max(1, Math.round(milliseconds / 1000)) : undefined;
};

// Handles MediaConvert's "job finished" event
module.exports = async detail => {
	const { videoHash, mode } = detail.userMetadata || {};
	const isBackfill = mode === "backfill";
	const video = videoHash && await getVideo(videoHash);

	// Deleted while it was converting
	if (!video) {
		return;
	}

	if (detail.status !== "COMPLETE") {
		// An old video keeps playing its original file if converting it fails
		await addVideo(new VideoModel(isBackfill
			? { ...video, ConvertRequestedOn: undefined }
			: { ...video, Status: "failed" }));
		return;
	}

	const baseName = isBackfill ? `${videoHash}-720` : videoHash;
	const fileName = `${baseName}.mp4`;
	const covers = await makeThumbnail(fileName, baseName);
	// Read again: making covers takes a while and the video may have been edited
	const latest = await getVideo(videoHash);

	if (!latest) {
		return;
	}

	await addVideo(new VideoModel({
		...latest,
		OriginalFileName: isBackfill ? latest.VideoFileName : latest.OriginalFileName,
		VideoFileName: fileName,
		ThumbnailName: covers[0] || latest.ThumbnailName,
		Duration: getDurationSeconds(detail) || latest.Duration || 1,
		Status: "ready"
	}));
};
