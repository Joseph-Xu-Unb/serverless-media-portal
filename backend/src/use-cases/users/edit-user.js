const addUser = require("../../application/users/add-user.js");
const getUser = require("../../application/users/get-user");
const listUsers = require("../../application/users/list-users");
const UserModel = require("../../persistence/entity-models/UserModel");

module.exports = async formData => {
	let existingUser = formData.UserHash ? await getUser(formData.UserHash) : null;

	if (!existingUser && formData.UserId) {
		const users = await listUsers();
		existingUser = users.find(x => x.UserId === formData.UserId);
	}

	if (!existingUser) {
		throw new Error("User not found");
	}

	const newUserModel = new UserModel({
		...existingUser,
		DisplayName: formData.DisplayName,
		Tags: formData.Tags
	});

	await addUser(newUserModel);
};
