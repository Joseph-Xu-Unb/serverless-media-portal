const UserDao = require("../../persistence/daos/UserDao");
const VideoDao = require("../../persistence/daos/VideoDao");
const VideoModel = require("../../persistence/entity-models/VideoModel");
const { isAdmin } = require("../../utility/access");

// Admin actions on an account: block or unblock, or mark the email as verified
module.exports = async (userId, { Blocked, EmailVerified } = {}) => {
	const user = (await UserDao.ListUsers()).find(x => userId && x.UserId === userId);

	if (!user) {
		throw new Error("No such user");
	}
	if (Blocked && isAdmin(user)) {
		throw new Error("Admins can't be blocked");
	}

	const changes = {};
	if (typeof EmailVerified === "boolean") {
		changes.EmailVerified = EmailVerified;
	}
	if (typeof Blocked === "boolean") {
		changes.Blocked = Blocked;
	}

	await UserDao.AddUser({ ...user, ...changes });

	// Blocking takes their videos down too; unblocking brings them back
	if (typeof Blocked === "boolean") {
		for (const video of await VideoDao.ListAllVideos()) {
			if (video.OwnerId === userId) {
				await VideoDao.AddVideo(new VideoModel({ ...video, OwnerBlocked: Blocked || undefined }));
			}
		}
	}
};
