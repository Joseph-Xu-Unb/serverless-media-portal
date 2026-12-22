const registerUser = require("../use-cases/users/register-user");
const VideoDao = require("../persistence/daos/VideoDao");
const UserDao = require("../persistence/daos/UserDao");
const { getMedia } = require("../utility/media-links");
const isValidUserHash = require("../utility/is-valid-user-hash");
const { extractQueryStringParam, handleErrors } = require("../utility/request-helpers");
const ResponseFactory = require("../utility/factories/ResponseFactory");
const { getVisibility, isReady, canOpenByLink, toPublicVideo } = require("../utility/public-views");

// Everything in this file can be called without logging in

module.exports.register = async event => {
	try {
		const { formData } = JSON.parse(event.body);
		await registerUser(formData);

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		if (e.code === "ConditionalCheckFailedException") {
			return ResponseFactory.getFailureResponse("Please choose a different name or password.");
		}
		return handleErrors("Error in register", e);
	}
};

module.exports.listPublicVideos = async () => {
	try {
		const all = await VideoDao.ListAllVideos();
		const media = await getMedia();
		const videos = all
			.filter(x => isReady(x) && getVisibility(x) === "public")
			.map(x => toPublicVideo(x, media));

		return ResponseFactory.getSuccessResponse({ videos });
	} catch (e) {
		return handleErrors("Error in listPublicVideos", e);
	}
};

module.exports.getSharedVideo = async event => {
	try {
		const videoHash = extractQueryStringParam(event, "videoHash");
		const video = videoHash && await VideoDao.GetVideo(videoHash);

		if (!video || !canOpenByLink(video)) {
			return ResponseFactory.getFailureResponse("Video not available");
		}

		return ResponseFactory.getSuccessResponse({ video: toPublicVideo(video, await getMedia()) });
	} catch (e) {
		return handleErrors("Error in getSharedVideo", e);
	}
};

// The email hash can only be built from the email and password, so a match proves both
module.exports.loginWithEmail = async event => {
	try {
		const { EmailHash } = JSON.parse(event.body);
		const users = isValidUserHash(EmailHash) ? await UserDao.ListUsers() : [];
		const user = users.find(x => x.EmailHash === EmailHash);

		if (!user) {
			return ResponseFactory.getFailureResponse("Wrong email or password");
		}

		return ResponseFactory.getSuccessResponse({ UserHash: user.UserHash });
	} catch (e) {
		return handleErrors("Error in loginWithEmail", e);
	}
};
