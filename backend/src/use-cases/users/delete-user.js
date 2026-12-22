const deleteUser = require("../../application/users/delete-user");
const getUser = require("../../application/users/get-user");
const listUsers = require("../../application/users/list-users");
const VideoDao = require("../../persistence/daos/VideoDao");
const changeVideo = require("../../application/videos/change-video");
const { isAdmin } = require("../../utility/access");

module.exports = async ({ userId, userHash } = {}) => {
	let user = userHash ? await getUser(userHash) : null;

	if (!user && userId) {
		const users = await listUsers();
		user = users.find(x => x.UserId === userId);
	}

	if (!user) {
		return;
	}

	// A removed member's videos come down with them. An admin's stay up.
	if (user.UserId && !isAdmin(user)) {
		const videos = await VideoDao.ListAllVideos();
		await Promise.all(
			videos
				.filter(video => video.OwnerId === user.UserId)
				.map(video => changeVideo(video.VideoHash, () => ({ OwnerBlocked: true })))
		);
	}

	await deleteUser(user.UserHash);
};
