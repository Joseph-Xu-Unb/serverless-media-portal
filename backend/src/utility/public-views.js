// Users who register themselves get these tags
const SELF_REGISTERED_TAGS = ["Member"];

/**
 * public:    anyone can watch, and it is listed for visitors
 * shareable: anyone with the link can watch, but visitors don't see it listed
 * private:   only signed-in users whose tags match (and admins)
 */
const VISIBILITIES = ["public", "shareable", "private"];

const getVisibility = video => {
	if (VISIBILITIES.includes(video.Visibility)) {
		return video.Visibility;
	}
	return video.Tags && video.Tags.includes("Public") ? "public" : "private";
};

// Videos uploaded before conversion existed have no status
const isReady = video => !video.Status || video.Status === "ready";

const canOpenByLink = video => isReady(video) && getVisibility(video) !== "private";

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

// Signed links, only ever attached to videos the viewer has already been allowed to see
const toLinks = (video, media) => ({
	VideoUrl: media.videoUrl(video.VideoFileName),
	CoverUrl: media.imageUrl(video.ThumbnailName)
});

const toVideoView = (video, user, media) => {
	const { Likes, SourceKey, OriginalFileName, ConvertRequestedOn, ...rest } = video;

	return {
		...rest,
		...toLinks(video, media),
		...toCounts(video, user),
		Visibility: getVisibility(video),
		Comments: toCommentViews(video.Comments, user)
	};
};

// What someone who is not signed in receives: no comments, likers or tags
const toPublicVideo = (video, media) => ({
	...toLinks(video, media),
	VideoHash: video.VideoHash,
	Title: video.Title,
	Description: video.Description,
	VideoDate: video.VideoDate,
	Duration: video.Duration,
	VideoFileName: video.VideoFileName,
	ThumbnailName: video.ThumbnailName,
	ViewCount: video.ViewCount,
	...toCounts(video),
	Visibility: getVisibility(video)
});

module.exports = {
	SELF_REGISTERED_TAGS, VISIBILITIES, getVisibility, isReady, canOpenByLink,
	toCommentViews, toCounts, toVideoView, toPublicVideo
};
