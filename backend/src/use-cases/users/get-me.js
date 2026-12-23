const limits = require("../../utility/upload-limits");
const { used, DAY } = require("../../utility/rate-limit");
const { isAdmin } = require("../../utility/access");

// What the app needs to know about the signed-in person
module.exports = async (user, media) => {
	const admin = isAdmin(user);

	return {
		UserId: user.UserId,
		DisplayName: user.DisplayName,
		Bio: user.Bio || "",
		PhotoUrl: user.PhotoName ? media.imageUrl(user.PhotoName) : undefined,
		IsAdmin: admin,
		Email: user.Email,
		EmailVerified: Boolean(user.EmailVerified),
		CanPost: Boolean(user.UserId),
		Subscriptions: Array.isArray(user.Subscriptions) ? user.Subscriptions : [],
		MaxUploadBytes: admin ? limits.ADMIN_MAX_BYTES : limits.MEMBER_MAX_BYTES,
		UploadsLeftToday: admin || !user.UserId
			? undefined
			: Math.max(0, limits.MEMBER_VIDEOS_PER_DAY - await used("upload", user.UserId, DAY))
	};
};
