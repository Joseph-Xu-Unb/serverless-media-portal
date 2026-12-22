const fs = require("fs");
const os = require("os");
const path = require("path");
const S3 = require("../../../persistence/storage/S3");
const generateThumbnailsFromVideo = require("./generate-thumbnails-from-video");

module.exports = async (videoFileName, baseName) => {
	const directory = await fs.promises.mkdtemp(path.join(os.tmpdir(), "covers-"));

	try {
		const videoPath = path.join(directory, "video.mp4");
		const res = await new S3().GetSdk()
			.getObject({ Bucket: process.env.videoBucketName, Key: videoFileName })
			.promise();
		await fs.promises.writeFile(videoPath, res.Body);

		return await generateThumbnailsFromVideo(videoPath, baseName);
	} finally {
		await fs.promises.rm(directory, { recursive: true, force: true });
	}
};
