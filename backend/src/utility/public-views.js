const access = require("./access");

// Users who register themselves get these tags
const SELF_REGISTERED_TAGS = ["Member"];

// A UserHash is the login credential, so it must never be sent to other viewers
const toCommentViews = (comments, user) => (comments || []).map(({ UserHash, ...comment }) => ({
	...comment,
	IsMine: Boolean(user && user.UserHash && UserHash === user.UserHash)
}));

const toCounts = (video, user) => ({
	LikeCount: (video.Likes || []).length,
	HasLiked: Boolean(user && user.UserHash && (video.Likes || []).includes(user.UserHash)),
	CommentCount: (video.Comments || []).length
});

const ownerDetails = (ownerId, media, owners) => {
	const owner = owners && owners.get(ownerId);

	return {
		OwnerId: ownerId,
		OwnerName: owner ? owner.DisplayName : undefined,
		OwnerPhotoUrl: owner && owner.PhotoName ? media.imageUrl(owner.PhotoName) : undefined
	};
};

const coverNames = video => [0, 1, 2].map(x => `${video.VideoFileName.replace(/\.mp4$/, "")}-${x}.jpg`);

// What anyone who may watch receives. Links are only attached after that has been checked.
const toPublicVideo = (video, media, owners, user) => ({
	VideoHash: video.VideoHash,
	Title: video.Title,
	Description: video.Description,
	VideoDate: video.VideoDate,
	Duration: video.Duration,
	VideoFileName: video.VideoFileName,
	ThumbnailName: video.ThumbnailName,
	VideoUrl: access.isReady(video) ? media.videoUrl(video.VideoFileName) : undefined,
	CoverUrl: access.isReady(video) ? media.imageUrl(video.ThumbnailName) : undefined,
	ViewCount: video.ViewCount,
	Status: video.Status || "ready",
	Visibility: access.getVisibility(video),
	...toCounts(video, user),
	...ownerDetails(video.OwnerId, media, owners)
});

// Signed-in viewers. Its owner and admins also see what is needed to manage it.
const toVideoView = (video, user, media, owners) => {
	const view = {
		...toPublicVideo(video, media, owners, user),
		Tags: video.Tags,
		Comments: toCommentViews(video.Comments, user),
		IsMine: access.isOwner(video, user),
		CanManage: access.canManage(video, user),
		IsSubscribed: Boolean(user && Array.isArray(user.Subscriptions) && user.Subscriptions.includes(video.OwnerId))
	};

	if (!view.CanManage) {
		return view;
	}

	return {
		...view,
		Hidden: access.isRemoved(video),
		OwnerBlocked: Boolean(video.OwnerBlocked),
		ReviewStatus: video.ReviewStatus || "approved",
		ReviewNote: video.ReviewNote || "",
		CoverOptions: access.isReady(video)
			? coverNames(video).map((name, index) => ({ index, url: media.imageUrl(name), selected: name === video.ThumbnailName }))
			: []
	};
};

module.exports = { SELF_REGISTERED_TAGS, coverNames, toCommentViews, toCounts, toVideoView, toPublicVideo };
