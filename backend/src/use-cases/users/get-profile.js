const VideoDao = require("../../persistence/daos/VideoDao");
const loadOwners = require("../../utility/owners");
const { toVideoView, toPublicVideo } = require("../../utility/public-views");
const { isAdmin, isListed } = require("../../utility/access");

// A member's page. viewer is undefined for visitors; each sees only what they may watch.
module.exports = async (userId, viewer, media) => {
	const owners = await loadOwners();
	const user = owners.get(userId);
	const isMe = Boolean(viewer && viewer.UserId === userId);

	if (!user || (user.Blocked && !isAdmin(viewer))) {
		throw new Error("No such profile");
	}

	const videos = (await VideoDao.ListAllVideos())
		// The owner also sees videos still converting, failed or hidden
		.filter(x => x.OwnerId === userId && (isMe || isListed(x, viewer)))
		.sort((a, b) => (a.UploadedOn < b.UploadedOn ? 1 : -1))
		.map(x => (viewer ? toVideoView(x, viewer, media, owners) : toPublicVideo(x, media, owners)));

	return {
		profile: {
			UserId: userId,
			DisplayName: user.DisplayName,
			Bio: user.Bio || "",
			PhotoUrl: user.PhotoName ? media.imageUrl(user.PhotoName) : undefined,
			IsMe: isMe,
			IsSubscribed: Boolean(viewer && Array.isArray(viewer.Subscriptions) && viewer.Subscriptions.includes(userId))
		},
		videos
	};
};
