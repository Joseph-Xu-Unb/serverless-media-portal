const S3 = require("../../persistence/storage/S3");
const getRandomString = require("../../utility/get-random-string");
const limits = require("../../utility/upload-limits");
const { consume, used, DAY } = require("../../utility/rate-limit");
const { isAdmin } = require("../../utility/access");

const CONTENT_TYPES = {
	".mp4": "video/mp4",
	".mov": "video/quicktime",
	".m4v": "video/x-m4v",
	".mkv": "video/x-matroska",
	".webm": "video/webm",
	".avi": "video/x-msvideo",
	".wmv": "video/x-ms-wmv",
	".flv": "video/x-flv",
	".3gp": "video/3gpp",
	".3g2": "video/3gpp2",
	".ts": "video/mp2t",
	".m2ts": "video/mp2t",
	".mpeg": "video/mpeg",
	".mpg": "video/mpeg",
	".ogv": "video/ogg"
};

module.exports = async ({ fileName, fileSize }, user) => {
	const match = String(fileName || "").toLowerCase().match(/(\.[a-z0-9]+)$/);
	const extension = match && Object.prototype.hasOwnProperty.call(CONTENT_TYPES, match[1]) ? match[1] : null;

	if (!extension) {
		throw new Error("Unsupported video format. Please choose MP4, MOV, MKV, WebM, AVI, WMV, FLV, 3GP, TS, or MPEG.");
	}
	if (!user.UserId) {
		throw new Error("This account isn't set up for posting yet");
	}

	const maxBytes = isAdmin(user) ? limits.ADMIN_MAX_BYTES : limits.MEMBER_MAX_BYTES;

	if (Number(fileSize) > maxBytes) {
		throw new Error(`That video is too big. The limit is ${maxBytes / 1024 / 1024} MB.`);
	}

	if (!isAdmin(user)) {
		if (await used("upload", user.UserId, DAY) >= limits.MEMBER_VIDEOS_PER_DAY) {
			throw new Error(`You can post ${limits.MEMBER_VIDEOS_PER_DAY} videos a day. Please try again tomorrow.`);
		}
		if (!await consume("upload-form", user.UserId, limits.MEMBER_FORMS_PER_DAY, DAY)) {
			throw new Error("Too many upload attempts today. Please try again tomorrow.");
		}
	}

	// Never the phone's file name: those repeat, and a repeat would replace someone's video
	const uploadKey = `uploads/${user.UserId}/${getRandomString(11)}${extension}`;
	const form = await new S3().CreateUploadForm(
		process.env.uploadBucketName, uploadKey, CONTENT_TYPES[extension], maxBytes
	);

	return { uploadKey, form, maxBytes };
};
