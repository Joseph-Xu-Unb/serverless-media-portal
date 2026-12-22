const VideoDao = require("../../persistence/daos/VideoDao");
const { getVisibility, isReady } = require("../../utility/public-views");

module.exports = async user => {
	const allVideos = await VideoDao.ListAllVideos();
	const videosWithTargetTags = filterVideosByTag(allVideos.filter(isReady), user.Tags);

	return videosWithTargetTags;
};

const filterVideosByTag = (videos, tags) => {
	if (tags.includes("Admin")) {
		return videos;
	} else {
		return videos.filter(x => getVisibility(x) === "public" || x.Tags.some(y => tags.includes(y)));
	}
};
