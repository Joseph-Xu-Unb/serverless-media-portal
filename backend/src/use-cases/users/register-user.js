const UserDao = require("../../persistence/daos/UserDao");
const UserModel = require("../../persistence/entity-models/UserModel");
const { SELF_REGISTERED_TAGS } = require("../../utility/public-views");

const USER_HASH_FORMAT = /^\$2a\$10\$yGsdhh0HUIWMoECia9IcLe[./A-Za-z0-9]{31}$/;

module.exports = async formData => {
	const { UserHash, DisplayName } = formData || {};

	if (typeof UserHash !== "string" || !USER_HASH_FORMAT.test(UserHash)) {
		throw new Error("Invalid registration");
	}

	if (typeof DisplayName !== "string" || !DisplayName.trim()) {
		throw new Error("A name is required");
	}

	// Tags are set here and never taken from the request
	const user = new UserModel({
		UserHash,
		DisplayName: DisplayName.trim(),
		Tags: [...SELF_REGISTERED_TAGS]
	});

	await UserDao.RegisterUser(user);
};
