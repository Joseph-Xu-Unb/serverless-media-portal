const UserDao = require("../../persistence/daos/UserDao");
const VideoDao = require("../../persistence/daos/VideoDao");
const changeVideo = require("../../application/videos/change-video");
const getRandomString = require("../../utility/get-random-string");
const { isAdmin } = require("../../utility/access");

const TEMPORARY_ADMIN = "Temporary Admin User";

// Safe to run on every deploy. Gives each user a public ID and gives videos
// that have no owner to the site owner (the ownerUsername setting, else the first real admin).
module.exports = async () => {
	const users = await UserDao.ListUsers();

	for (const user of users) {
		if (!user.UserId) {
			user.UserId = getRandomString(12);
			await UserDao.AddUser(user);
		}
	}

	const admins = users.filter(isAdmin).sort((a, b) => a.DisplayName.localeCompare(b.DisplayName));
	const wanted = (process.env.ownerUsername || "").toLowerCase();
	const owner = admins.find(x => x.DisplayName.toLowerCase() === wanted)
		|| admins.find(x => x.DisplayName !== TEMPORARY_ADMIN)
		|| admins[0];

	if (!owner) {
		return;
	}

	const ids = new Set(users.map(x => x.UserId));

	for (const video of await VideoDao.ListAllVideos()) {
		// Videos taken down with a removed member stay where they are
		if (!video.OwnerId || (!ids.has(video.OwnerId) && !video.OwnerBlocked)) {
			await changeVideo(video.VideoHash, latest => {
				const rawTitle = typeof latest.Title === "string" ? latest.Title.trim() : "";
				const Title = rawTitle ? rawTitle.slice(0, 50) : "Untitled";
				return { OwnerId: owner.UserId, Title };
			});
		}
	}
};
