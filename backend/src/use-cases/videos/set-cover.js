const retryOnConflict = require("../../utility/retry-on-conflict");
const addVideo = require("../../application/videos/add-video");
const getManageableVideo = require("../../application/videos/get-manageable-video");
const VideoModel = require("../../persistence/entity-models/VideoModel");
const S3 = require("../../persistence/storage/S3");
const { coverNames } = require("../../utility/public-views");
const { isReady } = require("../../utility/access");

// Picks one of the three frames taken after conversion
module.exports = async (videoHash, index, user) => retryOnConflict(async () => {
		const video = await getManageableVideo(videoHash, user);
		const name = isReady(video) ? coverNames(video)[index] : undefined;

		if (!name || !await new S3().GetSize(process.env.imageBucketName, name)) {
			throw new Error("That cover isn't available");
		}

		await addVideo(new VideoModel({ ...video, ThumbnailName: name }));
});
