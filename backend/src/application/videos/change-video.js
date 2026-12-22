const getVideo = require("./get-video");
const addVideo = require("./add-video");
const VideoModel = require("../../persistence/entity-models/VideoModel");
const retryOnConflict = require("../../utility/retry-on-conflict");

// Applies a change to the latest copy of a video. change() returns the fields to set, or null.
module.exports = async (videoHash, change) => retryOnConflict(async () => {
	const video = await getVideo(videoHash);
	const changes = video && change(video);

	if (changes) {
		await addVideo(new VideoModel({ ...video, ...changes }));
	}
});
