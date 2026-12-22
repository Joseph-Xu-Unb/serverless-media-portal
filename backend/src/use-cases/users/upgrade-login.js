const UserDao = require("../../persistence/daos/UserDao");
const VideoDao = require("../../persistence/daos/VideoDao");
const UserModel = require("../../persistence/entity-models/UserModel");
const VideoModel = require("../../persistence/entity-models/VideoModel");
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
		const likes = video.Likes || [];
		const comments = video.Comments || [];

		if (likes.includes(oldHash) || comments.some(x => x.UserHash === oldHash)) {
			await VideoDao.AddVideo(new VideoModel({
				...video,
				Likes: likes.map(swap),
				Comments: comments.map(x => ({ ...x, UserHash: swap(x.UserHash) }))
			}));
		}
	}

	await UserDao.DeleteUser(oldHash);
};
