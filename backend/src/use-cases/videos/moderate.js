const retryOnConflict = require("../../utility/retry-on-conflict");
const VideoDao = require("../../persistence/daos/VideoDao");
const addVideo = require("../../application/videos/add-video");
const getVideo = require("../../application/videos/get-video");
const VideoModel = require("../../persistence/entity-models/VideoModel");
const { isReady } = require("../../utility/access");

const ACTIONS = {
	approve: () => ({ ReviewStatus: "approved", ReviewNote: undefined, Hidden: undefined }),
	reject: reason => ({
		ReviewStatus: "rejected",
		ReviewNote: String(reason || "").trim().slice(0, 300) || undefined
	}),
	hide: () => ({ Hidden: true }),
	unhide: () => ({ Hidden: undefined }),
	dismiss: () => ({ Reports: undefined })
};

// Videos awaiting publishing review, rejected, reported, or hidden
module.exports.list = async () => (await VideoDao.ListAllVideos())
	.filter(x => isReady(x) && (
		x.ReviewStatus === "pending"
		|| x.ReviewStatus === "rejected"
		|| (x.Reports || []).length > 0
		|| x.Hidden
	))
	.sort((a, b) => {
		const aPending = a.ReviewStatus === "pending" ? 0 : 1;
		const bPending = b.ReviewStatus === "pending" ? 0 : 1;
		if (aPending !== bPending) return aPending - bPending;
		return (a.UploadedOn || a.VideoDate || "") < (b.UploadedOn || b.VideoDate || "") ? 1 : -1;
	});

module.exports.act = async (videoHash, action, reason) => retryOnConflict(async () => {
	const video = videoHash && await getVideo(videoHash);

	if (!video || !Object.prototype.hasOwnProperty.call(ACTIONS, action)) {
		throw new Error("Unknown video or action");
	}

	await addVideo(new VideoModel({ ...video, ...ACTIONS[action](reason) }));
});
