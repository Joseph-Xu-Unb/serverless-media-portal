const registerUser = require("../use-cases/users/register-user");
const VideoDao = require("../persistence/daos/VideoDao");
const { handleErrors } = require("../utility/request-helpers");
const ResponseFactory = require("../utility/factories/ResponseFactory");
const { PUBLIC_TAG, toPublicVideo } = require("../utility/public-views");

// Everything in this file can be called without logging in

module.exports.register = async event => {
	try {
		const { formData } = JSON.parse(event.body);
		await registerUser(formData);

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		if (e.code === "ConditionalCheckFailedException") {
			return ResponseFactory.getFailureResponse("That account already exists. Try logging in.");
		}
		return handleErrors("Error in register", e);
	}
};

module.exports.listPublicVideos = async () => {
	try {
		const all = await VideoDao.ListAllVideos();
		const videos = all
			.filter(x => x.Tags && x.Tags.includes(PUBLIC_TAG))
			.map(toPublicVideo);

		return ResponseFactory.getSuccessResponse({ videos });
	} catch (e) {
		return handleErrors("Error in listPublicVideos", e);
	}
};
