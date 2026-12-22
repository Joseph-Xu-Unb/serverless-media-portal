const deleteUser = require("../../application/users/delete-user");
const getUser = require("../../application/users/get-user");
const VideoDao = require("../../persistence/daos/VideoDao");
const VideoModel = require("../../persistence/entity-models/VideoModel");
const { isAdmin } = require("../../utility/access");

module.exports = async userHash => {
	const user = await getUser(userHash);

	// A removed member's videos come down with them. An admin's stay up.
	if (user && user.UserId && !isAdmin(user)) {
		for (const video of await VideoDao.ListAllVideos()) {
			if (video.OwnerId === user.UserId) {
				await VideoDao.AddVideo(new VideoModel({ ...video, OwnerBlocked: true }));
			}
		}
	}

	await deleteUser(userHash);
};
