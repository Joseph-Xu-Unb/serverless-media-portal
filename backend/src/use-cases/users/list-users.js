const listUsers = require("../../application/users/list-users");
const UserDao = require("../../persistence/daos/UserDao");
const UserModel = require("../../persistence/entity-models/UserModel");

const TEMP_ADMIN_HASH = "$2a$10$yGsdhh0HUIWMoECia9IcLeY2R8VMPeYLWSskup3bqHdbVAmNnGNRi";

module.exports = async () => {
	const users = await listUsers();

	return Promise.all(users.map(async user => {
		let record = user;
		if (!record.UserId) {
			record = new UserModel(record);
			await UserDao.AddUser(record);
		}

		const safeUser = { ...record };
		delete safeUser.UserHash;
		delete safeUser.EmailHash;

		return {
			...safeUser,
			IsTemporaryAdmin: record.UserHash === TEMP_ADMIN_HASH
		};
	}));
};
