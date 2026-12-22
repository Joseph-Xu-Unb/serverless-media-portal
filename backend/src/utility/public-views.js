// Videos with this tag can be watched without logging in
const PUBLIC_TAG = "Public";
// Self-registered users get these tags, so they see only videos carrying one of them
const SELF_REGISTERED_TAGS = ["Member", PUBLIC_TAG];

// A UserHash is the login credential, so it must never be sent to other viewers
const toCommentViews = (comments, user) => (comments || []).map(({ UserHash, ...comment }) => ({
	...comment,
	IsMine: Boolean(user && user.UserHash && UserHash === user.UserHash)
}));

const toVideoView = (video, user) => ({
	...video,
	Comments: toCommentViews(video.Comments, user)
});

const toPublicVideo = video => ({
	VideoHash: video.VideoHash,
	Title: video.Title,
	Description: video.Description,
	VideoDate: video.VideoDate,
	Duration: video.Duration,
	VideoFileName: video.VideoFileName,
	ThumbnailName: video.ThumbnailName,
	ViewCount: video.ViewCount,
	Tags: [PUBLIC_TAG]
});

module.exports = { PUBLIC_TAG, SELF_REGISTERED_TAGS, toCommentViews, toVideoView, toPublicVideo };
