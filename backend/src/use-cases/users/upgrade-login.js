const UserDao = require("../../persistence/daos/UserDao");
const VideoDao = require("../../persistence/daos/VideoDao");
const UserModel = require("../../persistence/entity-models/UserModel");
const changeVideo = require("../../application/videos/change-video");
const isValidUserHash = require("../../utility/is-valid-user-hash");

// Moves an account from the old name + birthday + password login to name + password
module.exports = async (newHash, user) => {
	if (!isValidUserHash(newHash)) {
		throw new Error("Invalid login");
	}

	const oldHash = user.UserHash;

	if (newHash === oldHash) {
		return;
	}

	// Fails if that login is already taken, leaving the old account as it was
	await UserDao.RegisterUser(new UserModel({ ...user, UserHash: newHash }));

	const swap = hash => (hash === oldHash ? newHash : hash);

	for (const video of await VideoDao.ListAllVideos()) {
		const isAffected = x => (x.Likes || []).includes(oldHash) || (x.Comments || []).some(c => c.UserHash === oldHash);

		if (isAffected(video)) {
			await changeVideo(video.VideoHash, latest => ({
				Likes: (latest.Likes || []).map(swap),
				Comments: (latest.Comments || []).map(x => ({ ...x, UserHash: swap(x.UserHash) }))
			}));
		}
	}

	await UserDao.DeleteUser(oldHash);
};
