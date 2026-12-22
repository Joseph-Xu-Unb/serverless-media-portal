const addUser = require("../../application/users/add-user.js");
const UserModel = require("../../persistence/entity-models/UserModel.js");

module.exports = async formData => {
	// Accounts the admin makes don't need to confirm an email
	const userModel = new UserModel({
		DisplayName: formData.DisplayName,
		UserHash: formData.UserHash,
		Tags: formData.Tags,
		EmailVerified: true
	});

	return addUser(userModel);
};
