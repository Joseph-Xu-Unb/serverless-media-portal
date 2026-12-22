const UserDao = require("../../persistence/daos/UserDao");
const S3 = require("../../persistence/storage/S3");
const getRandomString = require("../../utility/get-random-string");
const { consume, DAY } = require("../../utility/rate-limit");
const { isAdmin } = require("../../utility/access");

const PHOTO_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

module.exports.createPhotoUpload = async (contentType, user) => {
	const extension = Object.prototype.hasOwnProperty.call(PHOTO_TYPES, contentType) && PHOTO_TYPES[contentType];

	if (!extension) {
		throw new Error("Please choose a JPEG, PNG or WebP picture");
	}
	if (!user.UserId || !(isAdmin(user) || user.EmailVerified)) {
		throw new Error("Please verify your email address first");
	}
	if (!await consume("photo", user.UserId, 10, DAY)) {
		throw new Error("Too many photo changes today");
	}

	const photoKey = `avatars/${user.UserId}-${getRandomString(8)}.${extension}`;
	const form = await new S3().CreateUploadForm(process.env.imageBucketName, photoKey, contentType, MAX_PHOTO_BYTES);

	return { photoKey, form };
};

// Only the bio and photo: the username is part of how people log in
module.exports.save = async ({ Bio, PhotoKey }, user) => {
	const record = await UserDao.GetUser(user.UserHash);

	if (!record) {
		throw new Error("No such user");
	}
	// Visitors can see profiles, so writing on one needs a confirmed email, like posting
	if (!(isAdmin(record) || record.EmailVerified)) {
		throw new Error("Please verify your email address first");
	}

	const updated = { ...record };

	if (typeof Bio === "string") {
		updated.Bio = Bio.trim().slice(0, 160);
	}

	if (PhotoKey) {
		const isOwnPhoto = new RegExp(`^avatars/${record.UserId}-[A-Za-z0-9]{8}\\.(jpg|png|webp)$`).test(PhotoKey);

		if (!isOwnPhoto || !await new S3().GetSize(process.env.imageBucketName, PhotoKey)) {
			throw new Error("The photo did not finish uploading");
		}
		updated.PhotoName = PhotoKey;
	}

	await UserDao.AddUser(updated);

	if (record.PhotoName && record.PhotoName !== updated.PhotoName) {
		await new S3().Delete(process.env.imageBucketName, record.PhotoName);
	}
};
