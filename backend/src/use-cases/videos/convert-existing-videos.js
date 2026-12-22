const VideoDao = require("../../persistence/daos/VideoDao");
const changeVideo = require("../../application/videos/change-video");
const MediaConvert = require("../../persistence/storage/MediaConvert");

// Run by hand, once, for videos uploaded before conversion existed.
// Pass { "force": true } to retry ones whose conversion never reported back.
module.exports = async ({ force } = {}) => {
	const videos = (await VideoDao.ListAllVideos())
		.filter(x => !x.Status && (force || !x.ConvertRequestedOn));

	for (const video of videos) {
		await MediaConvert.CreateJob({
			input: `s3://${process.env.videoBucketName}/${video.VideoFileName}`,
			destination: `s3://${process.env.videoBucketName}/${video.VideoHash}-720`,
			metadata: { videoHash: video.VideoHash, mode: "backfill" }
		});
		await changeVideo(video.VideoHash, () => ({ ConvertRequestedOn: new Date().toISOString() }));
	}

	return { started: videos.length };
};
