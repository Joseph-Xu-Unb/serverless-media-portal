const retryOnConflict = require("../../utility/retry-on-conflict");
const VideoDao = require("../../persistence/daos/VideoDao");
const addVideo = require("../../application/videos/add-video");
const getVideo = require("../../application/videos/get-video");
const VideoModel = require("../../persistence/entity-models/VideoModel");
const { isPendingApproval, isReady } = require("../../utility/access");

const ACTIONS = {
	approve: () => ({ NeedsApproval: undefined, Reports: undefined }),
	hide: () => ({ Hidden: true }),
	unhide: () => ({ Hidden: undefined }),
	dismiss: () => ({ Reports: undefined })
};

// Videos waiting for a decision, reported, or already hidden
module.exports.list = async () => (await VideoDao.ListAllVideos()).filter(x => isReady(x) && (
	isPendingApproval(x) || (x.Reports || []).length > 0 || x.Hidden
));

module.exports.act = async (videoHash, action, seen) => retryOnConflict(async () => {
	const video = videoHash && await getVideo(videoHash);

	if (!video || !Object.prototype.hasOwnProperty.call(ACTIONS, action)) {
		throw new Error("Unknown video or action");
	}

	// Approval is for the words the admin was shown
	if (action === "approve" && (!seen || seen.Title !== video.Title || (seen.Description || "") !== (video.Description || ""))) {
		throw new Error("The caption changed. Please look again before approving.");
	}

	await addVideo(new VideoModel({ ...video, ...ACTIONS[action]() }));
});
