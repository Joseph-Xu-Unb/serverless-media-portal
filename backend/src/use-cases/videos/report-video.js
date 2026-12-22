const retryOnConflict = require("../../utility/retry-on-conflict");
const getVideo = require("../../application/videos/get-video");
const addVideo = require("../../application/videos/add-video");
const VideoModel = require("../../persistence/entity-models/VideoModel");
const { canView } = require("../../utility/access");
const { consume, DAY } = require("../../utility/rate-limit");

module.exports = async (videoHash, reason, user) => {
	if (!await consume("report", user.UserId || user.DisplayName, 20, DAY)) {
		throw new Error("Too many reports today");
	}

	await retryOnConflict(async () => {
		const video = videoHash && await getVideo(videoHash);

		if (!video || !canView(video, user)) {
			throw new Error("Video not available");
		}

		// One report per person, so the list can't be flooded
		const others = (video.Reports || []).filter(x => x.UserId !== user.UserId);

		await addVideo(new VideoModel({
			...video,
			Reports: [...others, {
				UserId: user.UserId,
				Reason: String(reason || "").slice(0, 300),
				CreatedOn: new Date().toISOString()
			}]
		}));
	});
};
