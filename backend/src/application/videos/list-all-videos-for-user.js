const VideoDao = require("../../persistence/daos/VideoDao");
const { isListed } = require("../../utility/access");

module.exports = async user => (await VideoDao.ListAllVideos()).filter(x => isListed(x, user));
