const retryOnConflict = require("../../utility/retry-on-conflict");
const VideoDao = require("../../persistence/daos/VideoDao");
const addVideo = require("../../application/videos/add-video");
const getVideo = require("../../application/videos/get-video");
const VideoModel = require("../../persistence/entity-models/VideoModel");
const { isReady } = require("../../utility/access");

const ACTIONS = {
	hide: () => ({ Hidden: true }),
	unhide: () => ({ Hidden: undefined }),
	dismiss: () => ({ Reports: undefined })
};

// Videos that were reported, or are hidden
module.exports.list = async () => (await VideoDao.ListAllVideos()).filter(x => isReady(x) && (
	(x.Reports || []).length > 0 || x.Hidden
));

module.exports.act = async (videoHash, action) => retryOnConflict(async () => {
	const video = videoHash && await getVideo(videoHash);

	if (!video || !Object.prototype.hasOwnProperty.call(ACTIONS, action)) {
		throw new Error("Unknown video or action");
	}

	await addVideo(new VideoModel({ ...video, ...ACTIONS[action]() }));
});
