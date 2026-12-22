const deleteVideo = require("../../application/videos/delete-video");
const getManageableVideo = require("../../application/videos/get-manageable-video");

module.exports = async (videoHash, user) => {
	await deleteVideo(await getManageableVideo(videoHash, user));
};
