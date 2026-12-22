const { canView } = require("../../utility/access");

module.exports = async (video, user) => canView(video, user);
