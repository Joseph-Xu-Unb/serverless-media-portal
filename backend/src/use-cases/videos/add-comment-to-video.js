const retryOnConflict = require("../../utility/retry-on-conflict");
const addVideo = require("../../application/videos/add-video");
const getVideo = require("../../application/videos/get-video");
const isUserAuthorizedToViewVideo = require("../../application/videos/is-user-authorized-to-view-video");
const VideoModel = require("../../persistence/entity-models/VideoModel");
const getRandomString = require("../../utility/get-random-string");
const { consume, HOUR } = require("../../utility/rate-limit");

module.exports = async (formData, user) => {
	const text = String(formData.CommentText || "").trim();

	if (!text || text.length > 500) {
		throw new Error("Comments must be 1 to 500 characters");
	}
	if (!await consume("comment", user.UserId || user.DisplayName, 30, HOUR)) {
		throw new Error("You're commenting very fast. Please wait a little.");
	}

	const newComment = createNewComment(formData, user);

	await retryOnConflict(async () => {
		const existingVideo = await getExistingVideo(formData.VideoHash, user);
		await addVideo(createVideoWithNewComment(existingVideo, newComment));
	});
};

const getExistingVideo = async (videoHash, user) => {
	const existingVideo = await getVideo(videoHash);

	if (!await isUserAuthorizedToViewVideo(existingVideo, user)) {
		throw new Error(`User is not authorized to interact with video ${videoHash}`);
	} else if (!existingVideo) {
		throw new Error(`No video found with hash ${videoHash}`);
	}

	return existingVideo;
};

const createNewComment = (formData, user) => {
	return {
		CommentHash: getRandomString(11),
		CommentText: String(formData.CommentText).trim(),
		UserDisplayName: user.DisplayName,
		UserHash: user.UserHash,
		CreatedOn: new Date().toISOString()
	};
};

const createVideoWithNewComment = (existingVideo, newComment) => {
	return new VideoModel({
		...existingVideo,
		Comments: [
			...existingVideo.Comments ?? [],
			newComment
		]
	});
};
