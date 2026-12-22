const addVideo = require("../../application/videos/add-video");
const getManageableVideo = require("../../application/videos/get-manageable-video");
const VideoModel = require("../../persistence/entity-models/VideoModel");
const { VISIBILITIES, isPendingApproval } = require("../../utility/access");

module.exports = async (videoHash, visibility, user) => {
	if (!VISIBILITIES.includes(visibility)) {
		throw new Error("Unknown visibility");
	}

	const video = await getManageableVideo(videoHash, user);

	const updated = new VideoModel({ ...video, Visibility: visibility });
	await addVideo(updated);

	return { PendingApproval: isPendingApproval(updated) };
};
