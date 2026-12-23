const getRandomString = require("../../utility/get-random-string");

const OPTIONAL_FIELDS = ["EmailVerified", "Blocked", "Bio", "PhotoName", "TermsAcceptedOn", "Subscriptions", "Playlists"];

module.exports = class UserModel {
	constructor(data) {
		if (!data) {
			throw new Error("No video data provided");
		}

		if (!data.UserHash) {
			throw new Error("A UserHash must be supplied");
		}

		if (!data.DisplayName || data.DisplayName.length > 75) {
			throw new Error("A DisplayName with max length of 75 characters is required");
		}

		if (!data.Tags) {
			this.Tags = [];
		} else if (!Array.isArray(data.Tags)) {
			throw new Error("Tags must be an array of strings");
		} else {
			this.Tags = data.Tags;
		}

		// Kept when an admin edits the user
		if (data.Email) {
			this.Email = data.Email;
			this.EmailHash = data.EmailHash;
		}

		for (const field of OPTIONAL_FIELDS) {
			if (data[field] !== undefined) {
				this[field] = data[field];
			}
		}

		// Shown to other people. The UserHash is the login, so it never is.
		this.UserId = data.UserId || getRandomString(12);
		this.UserHash = data.UserHash;
		this.DisplayName = data.DisplayName;
	}
};
