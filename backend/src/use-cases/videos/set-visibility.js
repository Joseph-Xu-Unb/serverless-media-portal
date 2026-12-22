const getVideo = require("../../application/videos/get-video");
const addVideo = require("../../application/videos/add-video");
const VideoModel = require("../../persistence/entity-models/VideoModel");
const { VISIBILITIES } = require("../../utility/public-views");

module.exports = async (videoHash, visibility) => {
	if (!VISIBILITIES.includes(visibility)) {
		throw new Error("Unknown visibility");
	}

	const video = await getVideo(videoHash);

	if (!video) {
		throw new Error(`No video found with hash ${videoHash}`);
	}

	await addVideo(new VideoModel({ ...video, Visibility: visibility }));
};
