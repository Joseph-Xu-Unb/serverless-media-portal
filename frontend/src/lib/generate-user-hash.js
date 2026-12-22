import bcrypt from "bcryptjs";

// Keeps letters in any language, so Chinese names are not reduced to nothing
export const sanitizeName = name => name.toLowerCase().replace(/[^\p{L}\p{N}_]/gu, "");

// Accounts created earlier dropped every non-English letter from the name
const sanitizeNameLegacy = name => name.toLowerCase().replace(/\W/g, "");

const hashFor = (...parts) => {
	const salt = "$2a$10$yGsdhh0HUIWMoECia9IcLe";
	const stringToHash = parts.join("/");
	const hash = bcrypt.hashSync(stringToHash, salt);

	return hash;
};

// Accounts made before birthdays were dropped from the login
export const generateBirthdayHashes = (name, dateOfBirth, password) => [
	hashFor(sanitizeName(name), dateOfBirth, password),
	hashFor(sanitizeNameLegacy(name), dateOfBirth, password)
];

export default (name, password) => hashFor(sanitizeName(name), password);

export const generateEmailHash = (email, password) => hashFor(email.trim().toLowerCase(), password);
