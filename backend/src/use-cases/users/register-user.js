const UserDao = require("../../persistence/daos/UserDao");
const UserModel = require("../../persistence/entity-models/UserModel");
const { SELF_REGISTERED_TAGS } = require("../../utility/public-views");

const isValidUserHash = require("../../utility/is-valid-user-hash");

module.exports = async formData => {
	const { UserHash, DisplayName, Email, EmailHash, AcceptedTerms } = formData || {};

	if (AcceptedTerms !== true) {
		throw new Error("Please accept the terms to sign up");
	}

	if (!isValidUserHash(UserHash) || !isValidUserHash(EmailHash)) {
		throw new Error("Invalid registration");
	}

	if (typeof DisplayName !== "string" || !DisplayName.trim()) {
		throw new Error("A name is required");
	}

	// "@" is how the login screen tells an email from a username
	if (DisplayName.includes("@")) {
		throw new Error("A username can't contain @");
	}

	const email = typeof Email === "string" ? Email.trim().toLowerCase() : "";
	if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
		throw new Error("A valid email address is required");
	}

	const username = DisplayName.trim().toLowerCase();
	const users = await UserDao.ListUsers();
	if (users.some(x => (x.DisplayName || "").trim().toLowerCase() === username)) {
		throw new Error("That username is taken");
	}
	if (users.some(x => x.Email === email)) {
		throw new Error("That email is already registered");
	}

	// Tags are set here and never taken from the request
	const user = new UserModel({
		UserHash,
		DisplayName: DisplayName.trim(),
		Email: email,
		EmailHash,
		EmailVerified: false,
		Tags: [...SELF_REGISTERED_TAGS],
		TermsAcceptedOn: new Date().toISOString()
	});

	await UserDao.RegisterUser(user);

	return user;
};
