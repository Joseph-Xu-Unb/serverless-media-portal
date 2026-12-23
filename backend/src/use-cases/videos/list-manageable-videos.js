const VideoDao = require("../../persistence/daos/VideoDao");
const { isAdmin, isOwner } = require("../../utility/access");

// Admins can manage every video on the portal; regular users can manage their own uploads.
module.exports = async user => {
	const videos = await VideoDao.ListAllVideos();
	const admin = isAdmin(user);

	return videos
		.filter(v => admin || isOwner(v, user))
		.sort((a, b) => {
			const aKey = a.UploadedOn || a.VideoDate || "";
			const bKey = b.UploadedOn || b.VideoDate || "";
			return aKey < bKey ? 1 : -1;
		});
};
