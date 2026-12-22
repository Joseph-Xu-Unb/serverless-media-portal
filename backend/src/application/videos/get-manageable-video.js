const getVideo = require("./get-video");
const { canManage } = require("../../utility/access");

// Throws unless this user owns the video or is an admin
module.exports = async (videoHash, user) => {
	const video = videoHash && await getVideo(videoHash);

	if (!video || !canManage(video, user)) {
		throw new Error(`You can't change video ${videoHash}`);
	}

	return video;
};
