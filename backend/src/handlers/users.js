const { extractQueryStringParam, handleErrors } = require("../utility/request-helpers");
const ResponseFactory = require("../utility/factories/ResponseFactory");
const listUsers = require("../use-cases/users/list-users");
const addUser = require("../use-cases/users/add-user");
const editUser = require("../use-cases/users/edit-user");
const deleteUser = require("../use-cases/users/delete-user");
const upgradeLogin = require("../use-cases/users/upgrade-login");
const setUserStatus = require("../use-cases/users/set-user-status");
const verifyEmail = require("../use-cases/users/verify-email");
const getMe = require("../use-cases/users/get-me");
const getProfile = require("../use-cases/users/get-profile");
const updateProfile = require("../use-cases/users/update-profile");
const toggleSubscription = require("../use-cases/users/toggle-subscription");
const listSubscriptions = require("../use-cases/users/list-subscriptions");
const playlists = require("../use-cases/users/playlists");
const getNotifications = require("../use-cases/users/get-notifications");
const { getMedia } = require("../utility/media-links");
const { getUserFromEvent } = require("../utility/request-helpers");

module.exports.listUsers = async () => {
	try {
		const users = await listUsers();

		return ResponseFactory.getSuccessResponse({ users });
	} catch (e) {
		return handleErrors("Error in listUsers", e);
	}
};

module.exports.addUser = async event => {
	try {
		const { formData } = JSON.parse(event.body);
		const users = await addUser(formData);

		return ResponseFactory.getSuccessResponse({ users });
	} catch (e) {
		return handleErrors("Error in addUser", e);
	}
};

module.exports.editUser = async event => {
	try {
		const { formData } = JSON.parse(event.body);
		const users = await editUser(formData);

		return ResponseFactory.getSuccessResponse({ users });
	} catch (e) {
		return handleErrors("Error in editUser", e);
	}
};

module.exports.deleteUser = async event => {
	try {
		const userId = extractQueryStringParam(event, "userId");
		const userHash = extractQueryStringParam(event, "userHash");
		await deleteUser({ userId, userHash });

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		return handleErrors("Error in deleteUser", e);
	}
};

module.exports.upgradeLogin = async event => {
	try {
		const { UserHash } = JSON.parse(event.body);
		await upgradeLogin(UserHash, getUserFromEvent(event));

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		return handleErrors("Error in upgradeLogin", e);
	}
};

module.exports.setUserStatus = async event => {
	try {
		const { UserId, Blocked, EmailVerified } = JSON.parse(event.body);
		await setUserStatus(UserId, { Blocked, EmailVerified });

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		return handleErrors("Error in setUserStatus", e);
	}
};

module.exports.sendVerificationEmail = async event => {
	try {
		await verifyEmail.send(getUserFromEvent(event));

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		return handleErrors("Error in sendVerificationEmail", e);
	}
};

module.exports.getMe = async event => {
	try {
		const me = await getMe(getUserFromEvent(event), await getMedia());

		return ResponseFactory.getSuccessResponse({ me });
	} catch (e) {
		return handleErrors("Error in getMe", e);
	}
};

module.exports.getProfile = async event => {
	try {
		const user = getUserFromEvent(event);
		const userId = extractQueryStringParam(event, "userId") || user.UserId;

		return ResponseFactory.getSuccessResponse(await getProfile(userId, user, await getMedia()));
	} catch (e) {
		return handleErrors("Error in getProfile", e);
	}
};

module.exports.createPhotoUpload = async event => {
	try {
		const { ContentType } = JSON.parse(event.body);
		const upload = await updateProfile.createPhotoUpload(ContentType, getUserFromEvent(event));

		return ResponseFactory.getSuccessResponse(upload);
	} catch (e) {
		return handleErrors("Error in createPhotoUpload", e);
	}
};

module.exports.updateProfile = async event => {
	try {
		await updateProfile.save(JSON.parse(event.body), getUserFromEvent(event));

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		return handleErrors("Error in updateProfile", e);
	}
};

module.exports.toggleSubscription = async event => {
	try {
		const { TargetUserId, Subscribed } = JSON.parse(event.body);
		const result = await toggleSubscription(TargetUserId, Subscribed, getUserFromEvent(event));

		return ResponseFactory.getSuccessResponse(result);
	} catch (e) {
		return handleErrors("Error in toggleSubscription", e);
	}
};

module.exports.listSubscriptions = async event => {
	try {
		const result = await listSubscriptions(getUserFromEvent(event), await getMedia());

		return ResponseFactory.getSuccessResponse(result);
	} catch (e) {
		return handleErrors("Error in listSubscriptions", e);
	}
};

module.exports.listPlaylists = async event => {
	try {
		const result = await playlists.list(getUserFromEvent(event), await getMedia());

		return ResponseFactory.getSuccessResponse(result);
	} catch (e) {
		return handleErrors("Error in listPlaylists", e);
	}
};

module.exports.createPlaylist = async event => {
	try {
		const { Name, VideoHash } = JSON.parse(event.body);
		const result = await playlists.create(Name, VideoHash, getUserFromEvent(event));

		return ResponseFactory.getSuccessResponse(result);
	} catch (e) {
		return handleErrors("Error in createPlaylist", e);
	}
};

module.exports.deletePlaylist = async event => {
	try {
		const { PlaylistId } = JSON.parse(event.body);
		const result = await playlists.remove(PlaylistId, getUserFromEvent(event));

		return ResponseFactory.getSuccessResponse(result);
	} catch (e) {
		return handleErrors("Error in deletePlaylist", e);
	}
};

module.exports.togglePlaylistVideo = async event => {
	try {
		const { PlaylistId, VideoHash, Included } = JSON.parse(event.body);
		const result = await playlists.toggleVideo(PlaylistId, VideoHash, Included, getUserFromEvent(event));

		return ResponseFactory.getSuccessResponse(result);
	} catch (e) {
		return handleErrors("Error in togglePlaylistVideo", e);
	}
};

module.exports.getNotifications = async event => {
	try {
		const result = await getNotifications(getUserFromEvent(event), await getMedia());

		return ResponseFactory.getSuccessResponse(result);
	} catch (e) {
		return handleErrors("Error in getNotifications", e);
	}
};
