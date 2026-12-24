const registerUser = require("../use-cases/users/register-user");
const getProfile = require("../use-cases/users/get-profile");
const verifyEmail = require("../use-cases/users/verify-email");
const loadOwners = require("../utility/owners");
const { consume, HOUR } = require("../utility/rate-limit");
const VideoDao = require("../persistence/daos/VideoDao");
const UserDao = require("../persistence/daos/UserDao");
const { getMedia } = require("../utility/media-links");
const isValidUserHash = require("../utility/is-valid-user-hash");
const { extractQueryStringParam, getSourceIp, handleErrors } = require("../utility/request-helpers");
const ResponseFactory = require("../utility/factories/ResponseFactory");
const { canOpenByLink, isListed } = require("../utility/access");
const { toPublicVideo } = require("../utility/public-views");

// Everything in this file can be called without logging in

module.exports.register = async event => {
	try {
		const { formData } = JSON.parse(event.body);

		if (!await consume("register", getSourceIp(event), 5, HOUR)) {
			return ResponseFactory.getFailureResponse("Too many sign-ups from this network. Please try again later.");
		}

		const user = await registerUser(formData);

		try {
			await verifyEmail.send(user);
		} catch (e) {
			// They can ask for it again after signing in
			console.log(e);
		}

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
		const owners = await loadOwners();
		const videos = all
			.filter(x => isListed(x))
			.map(x => toPublicVideo(x, media, owners));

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

		return ResponseFactory.getSuccessResponse({ video: toPublicVideo(video, await getMedia(), await loadOwners()) });
	} catch (e) {
		return handleErrors("Error in getSharedVideo", e);
	}
};

// The email hash can only be built from the email and password, so a match proves both
module.exports.loginWithEmail = async event => {
	try {
		const { EmailHash } = JSON.parse(event.body);

		if (!await consume("email-login", getSourceIp(event), 10, HOUR / 6)) {
			return ResponseFactory.getFailureResponse("Too many tries. Please wait ten minutes.");
		}

		const users = isValidUserHash(EmailHash) ? await UserDao.ListUsers() : [];
		const user = users.find(x => x.EmailHash === EmailHash);

		if (!user || user.Blocked) {
			return ResponseFactory.getFailureResponse("Wrong email or password");
		}
		if (user.EmailVerified === false) {
			return ResponseFactory.getFailureResponse("请先打开邮箱点击验证链接，完成验证后再登录。");
		}

		return ResponseFactory.getSuccessResponse({ UserHash: user.UserHash });
	} catch (e) {
		return handleErrors("Error in loginWithEmail", e);
	}
};

module.exports.verifyEmail = async event => {
	try {
		const { token } = JSON.parse(event.body);
		await verifyEmail.confirm(token);

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		return handleErrors("Error in verifyEmail", e);
	}
};

module.exports.getPublicProfile = async event => {
	try {
		const userId = extractQueryStringParam(event, "userId");

		return ResponseFactory.getSuccessResponse(await getProfile(userId, undefined, await getMedia()));
	} catch (e) {
		return handleErrors("Error in getPublicProfile", e);
	}
};
