const addViewToVideo = require("../use-cases/videos/add-view-to-video");
const editVideo = require("../use-cases/videos/edit-video");
const getVideo = require("../use-cases/videos/get-video");
const listAllVideosForUser = require("../use-cases/videos/list-all-videos-for-user");
const listManageableVideos = require("../use-cases/videos/list-manageable-videos");
const listRandomVideos = require("../use-cases/videos/list-random-videos");
const { extractQueryStringParam, getUserFromEvent, handleErrors } = require("../utility/request-helpers");
const ResponseFactory = require("../utility/factories/ResponseFactory");
const { getMedia } = require("../utility/media-links");
const createUpload = require("../use-cases/videos/create-upload");
const reportVideo = require("../use-cases/videos/report-video");
const moderate = require("../use-cases/videos/moderate");
const setCover = require("../use-cases/videos/set-cover");
const loadOwners = require("../utility/owners");
const addVideo = require("../use-cases/videos/add-video");
const { toVideoView, toCommentViews, toCounts } = require("../utility/public-views");
const toggleLike = require("../use-cases/videos/toggle-like");
const setVisibility = require("../use-cases/videos/set-visibility");
const deleteVideo = require("../use-cases/videos/delete-video");
const getCommentsForVideo = require("../use-cases/videos/get-comments-for-video");
const addCommentToVideo = require("../use-cases/videos/add-comment-to-video");
const deleteCommentFromVideo = require("../use-cases/videos/delete-comment-from-video");

module.exports.listAllVideosForUser = async event => {
	try {
		const user = getUserFromEvent(event);
		const videos = await listAllVideosForUser(user);
		const media = await getMedia();
		const owners = await loadOwners();

		return ResponseFactory.getSuccessResponse({ videos: videos.map(x => toVideoView(x, user, media, owners)) });
	} catch (e) {
		return handleErrors("Error in listAllVideosForUser", e);
	}
};

module.exports.listManageableVideos = async event => {
	try {
		const user = getUserFromEvent(event);
		const videos = await listManageableVideos(user);
		const media = await getMedia();
		const owners = await loadOwners();

		return ResponseFactory.getSuccessResponse({ videos: videos.map(x => toVideoView(x, user, media, owners)) });
	} catch (e) {
		return handleErrors("Error in listManageableVideos", e);
	}
};

module.exports.getVideo = async event => {
	try {
		const videoHash = extractQueryStringParam(event, "videoHash");
		const user = getUserFromEvent(event);
		const video = await getVideo(videoHash, user);

		return ResponseFactory.getSuccessResponse({ video: toVideoView(video, user, await getMedia(), await loadOwners()) });
	} catch (e) {
		return handleErrors("Error in getVideo", e);
	}
};

module.exports.listRandomVideos = async event => {
	try {
		const user = getUserFromEvent(event);
		const videos = await listRandomVideos(
			user,
			extractQueryStringParam(event, "count") || 5
		);
		const media = await getMedia();
		const owners = await loadOwners();

		return ResponseFactory.getSuccessResponse({ videos: videos.map(x => toVideoView(x, user, media, owners)) });
	} catch (e) {
		return handleErrors("Error in listRandomVideos", e);
	}
};

module.exports.addViewToVideo = async event => {
	try {
		const videoHash = extractQueryStringParam(event, "videoHash");
		await addViewToVideo(videoHash, getUserFromEvent(event));

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		return handleErrors("Error in addViewToVideo", e);
	}
};

module.exports.editVideo = async event => {
	try {
		const { video } = JSON.parse(event.body);
		await editVideo(video, getUserFromEvent(event));

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		return handleErrors("Error in editVideo", e);
	}
};

module.exports.deleteVideo = async event => {
	try {
		await deleteVideo(extractQueryStringParam(event, "videoHash"), getUserFromEvent(event));

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		return handleErrors("Error in deleteVideo", e);
	}
};

module.exports.createUpload = async event => {
	try {
		const { formData } = JSON.parse(event.body);

		return ResponseFactory.getSuccessResponse(await createUpload(formData, getUserFromEvent(event)));
	} catch (e) {
		return handleErrors("Error in createUpload", e);
	}
};

module.exports.addVideo = async event => {
	try {
		const { formData } = JSON.parse(event.body);
		const VideoHash = await addVideo(formData, getUserFromEvent(event));

		return ResponseFactory.getSuccessResponse({ VideoHash });
	} catch (e) {
		return handleErrors("Error in addVideo", e);
	}
};

module.exports.getCommentsForVideo = async event => {
	try {
		const videoHash = extractQueryStringParam(event, "videoHash");
		const user = getUserFromEvent(event);
		const comments = await getCommentsForVideo(videoHash, user);

		return ResponseFactory.getSuccessResponse({ comments: toCommentViews(comments, user) });
	} catch (e) {
		return handleErrors("Error in getCommentsForVideo", e);
	}
};

module.exports.addCommentToVideo = async event => {
	try {
		const { formData } = JSON.parse(event.body);
		const user = getUserFromEvent(event);

		await addCommentToVideo(formData, user);

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		return handleErrors("Error in addCommentToVideo", e);
	}
};

module.exports.deleteCommentFromVideo = async event => {
	try {
		const videoHash = extractQueryStringParam(event, "videoHash");
		const commentHash = extractQueryStringParam(event, "commentHash");
		const user = getUserFromEvent(event);

		await deleteCommentFromVideo(videoHash, commentHash, user);

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		return handleErrors("Error in deleteCommentFromVideo", e);
	}
};

module.exports.toggleLike = async event => {
	try {
		const { VideoHash, Liked } = JSON.parse(event.body);
		const user = getUserFromEvent(event);
		const video = await toggleLike(VideoHash, Boolean(Liked), user);

		return ResponseFactory.getSuccessResponse(toCounts(video, user));
	} catch (e) {
		return handleErrors("Error in toggleLike", e);
	}
};

module.exports.setVisibility = async event => {
	try {
		const { VideoHash, Visibility } = JSON.parse(event.body);
		await setVisibility(VideoHash, Visibility, getUserFromEvent(event));

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		return handleErrors("Error in setVisibility", e);
	}
};

module.exports.reportVideo = async event => {
	try {
		const { VideoHash, Reason } = JSON.parse(event.body);
		await reportVideo(VideoHash, Reason, getUserFromEvent(event));

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		return handleErrors("Error in reportVideo", e);
	}
};

// Admin only
module.exports.listModeration = async event => {
	try {
		const user = getUserFromEvent(event);
		const media = await getMedia();
		const owners = await loadOwners();
		const videos = (await moderate.list()).map(x => ({
			...toVideoView(x, user, media, owners),
			Reports: (x.Reports || []).map(report => ({
				...report,
				DisplayName: (owners.get(report.UserId) || {}).DisplayName
			}))
		}));
		// No UserHash: the screen doesn't need anyone's login
		const users = [...owners.values()].map(x => ({
			UserId: x.UserId,
			DisplayName: x.DisplayName,
			Email: x.Email,
			EmailVerified: Boolean(x.EmailVerified),
			Blocked: Boolean(x.Blocked),
			IsAdmin: (x.Tags || []).includes("Admin")
		}));

		return ResponseFactory.getSuccessResponse({ videos, users });
	} catch (e) {
		return handleErrors("Error in listModeration", e);
	}
};

module.exports.moderateVideo = async event => {
	try {
		const { VideoHash, Action, Reason } = JSON.parse(event.body);
		await moderate.act(VideoHash, Action, Reason);

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		return handleErrors("Error in moderateVideo", e);
	}
};

module.exports.setCover = async event => {
	try {
		const { VideoHash, Index } = JSON.parse(event.body);
		await setCover(VideoHash, Index, getUserFromEvent(event));

		return ResponseFactory.getSuccessResponse();
	} catch (e) {
		return handleErrors("Error in setCover", e);
	}
};
