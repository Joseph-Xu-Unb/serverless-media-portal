const crypto = require("crypto");

const CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

// Video IDs are what protects forwarded links, so they must not be guessable
module.exports = length => Array.from(
	{ length },
	() => CHARACTERS[crypto.randomInt(CHARACTERS.length)]
).join("");
