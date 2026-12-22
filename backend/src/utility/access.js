// Who may see and change a video. Every endpoint goes through these.

/**
 * public:  anyone can watch and forward it, and it is listed for visitors
 * private: only its owner, admins, and members whose tags match
 */
const VISIBILITIES = ["public", "private"];

const storedVisibility = video => {
	// A link-only setting that no longer exists. Never make such a video wider than it was asked to be.
	if (video.Visibility === "shareable") {
		return "private";
	}
	if (VISIBILITIES.includes(video.Visibility)) {
		return video.Visibility;
	}
	return video.Tags && video.Tags.includes("Public") ? "public" : "private";
};

// A member's video is not public until an admin has approved it
const isPendingApproval = video => Boolean(video.NeedsApproval) && storedVisibility(video) === "public";

const getVisibility = video => (isPendingApproval(video) ? "private" : storedVisibility(video));

// Videos uploaded before conversion existed have no status
const isReady = video => !video.Status || video.Status === "ready";

// Hidden by an admin, or its owner is blocked
const isRemoved = video => Boolean(video.Hidden || video.OwnerBlocked);

const isAdmin = user => Boolean(user && user.Tags && user.Tags.includes("Admin"));
const isOwner = (video, user) => Boolean(user && user.UserId && video.OwnerId === user.UserId);
const canManage = (video, user) => isAdmin(user) || isOwner(video, user);
const hasMatchingTag = (video, user) => Boolean(user) && (video.Tags || []).some(x => (user.Tags || []).includes(x));

// For visitors who are not signed in and have the link
const canOpenByLink = video => isReady(video) && !isRemoved(video) && getVisibility(video) !== "private";

const canView = (video, user) => Boolean(video) && (
	canManage(video, user)
	|| canOpenByLink(video)
	|| (isReady(video) && !isRemoved(video) && hasMatchingTag(video, user))
);

// Whether it belongs in this viewer's feed (user is undefined for visitors)
const isListed = (video, user) => {
	if (!isReady(video) || isRemoved(video)) {
		return false;
	}

	return getVisibility(video) === "public"
		|| isAdmin(user)
		|| isOwner(video, user)
		|| hasMatchingTag(video, user);
};

module.exports = {
	VISIBILITIES, storedVisibility, getVisibility, isPendingApproval, isReady, isRemoved,
	isAdmin, isOwner, canManage, canOpenByLink, canView, isListed
};
