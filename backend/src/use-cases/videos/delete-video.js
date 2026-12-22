const deleteVideo = require("../../application/videos/delete-video");
const getVideo = require("../../application/videos/get-video");

module.exports = async videoHash => {
	const video = await getVideo(videoHash);

	if (!video) {
		throw new Error(`No video with hash ${videoHash} found`);
	}

	await deleteVideo(video);
};
