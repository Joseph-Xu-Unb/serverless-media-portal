import bcrypt from "bcryptjs";

// Keeps letters in any language, so Chinese names are not reduced to nothing
export const sanitizeName = name => name.toLowerCase().replace(/[^\p{L}\p{N}_]/gu, "");

// Accounts created earlier dropped every non-English letter from the name
const sanitizeNameLegacy = name => name.toLowerCase().replace(/\W/g, "");

const hashFor = (sanitizedName, dateOfBirth, password) => {
	const salt = "$2a$10$yGsdhh0HUIWMoECia9IcLe";
	const stringToHash = `${sanitizedName}/${dateOfBirth}/${password}`;
	const hash = bcrypt.hashSync(stringToHash, salt);

	return hash;
};

export const generateLegacyUserHash = (name, dateOfBirth, password) =>
	hashFor(sanitizeNameLegacy(name), dateOfBirth, password);

export default (name, dateOfBirth, password) =>
	hashFor(sanitizeName(name), dateOfBirth, password);
