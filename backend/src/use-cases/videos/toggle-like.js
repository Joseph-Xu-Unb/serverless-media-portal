const retryOnConflict = require("../../utility/retry-on-conflict");
const getVideo = require("./get-video");
const addVideo = require("../../application/videos/add-video");
const VideoModel = require("../../persistence/entity-models/VideoModel");

module.exports = async (videoHash, liked, user) => retryOnConflict(async () => {
		// get-video throws if this user may not see the video
		const video = await getVideo(videoHash, user);
		const others = (video.Likes || []).filter(x => x !== user.UserHash);
		const updated = new VideoModel({
			...video,
			Likes: liked ? [...others, user.UserHash] : others
		});

		await addVideo(updated);

		return updated;
});
