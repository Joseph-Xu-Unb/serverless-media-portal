const UserDao = require("../persistence/daos/UserDao");

// UserId -> user, for showing names and photos next to videos
module.exports = async () => new Map(
	(await UserDao.ListUsers()).filter(x => x.UserId).map(x => [x.UserId, x])
);
