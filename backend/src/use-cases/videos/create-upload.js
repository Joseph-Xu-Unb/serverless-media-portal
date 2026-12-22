const S3 = require("../../persistence/storage/S3");
const getRandomString = require("../../utility/get-random-string");

const CONTENT_TYPES = { ".mp4": "video/mp4", ".mov": "video/quicktime" };
const MAX_BYTES = 512 * 1024 * 1024;

module.exports = async ({ fileName }) => {
	const extension = (String(fileName || "").toLowerCase().match(/\.(mp4|mov)$/) || [])[0];

	if (!extension) {
		throw new Error("Please choose an .mp4 or .mov video");
	}

	// Never the phone's file name: those repeat, and a repeat would replace someone's video
	const uploadKey = `uploads/${getRandomString(11)}${extension}`;
	const form = await new S3().CreateUploadForm(
		process.env.uploadBucketName, uploadKey, CONTENT_TYPES[extension], MAX_BYTES
	);

	return { uploadKey, form, maxBytes: MAX_BYTES };
};
