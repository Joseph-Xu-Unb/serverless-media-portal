const authorizeUser = require("./authorize-user");
const { isAdmin } = require("../../utility/access");

module.exports = async userHash => {
	const res = await authorizeUser(userHash);

	return res.authorized && !isAdmin(res.userObj) ? { authorized: false } : res;
};
