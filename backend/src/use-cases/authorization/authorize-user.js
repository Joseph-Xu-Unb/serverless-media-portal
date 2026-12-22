const getUser = require("../../application/users/get-user");

module.exports = async userHash => {
	const user = userHash && await getUser(userHash);

	if (user && !user.Blocked) {
		return { authorized: true, userObj: user };
	}

	return { authorized: false, isUnknownLogin: !user };
};
