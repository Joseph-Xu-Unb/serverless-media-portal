const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const S3 = require("../../../persistence/storage/S3");

// Where the Lambda layer puts them
const ffmpegPath = () => process.env.ffmpegPath || "/opt/bin/ffmpeg";
const ffprobePath = () => process.env.ffprobePath || "/opt/bin/ffprobe";

// Start, middle and end, so there is a real choice of cover
const POSITIONS = [0.1, 0.5, 0.9];

const getDuration = videoPath => {
	const res = spawnSync(ffprobePath(), [
		"-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", videoPath
	]);

	return Number(String(res.stdout || "").trim()) || 0;
};

const extractFrame = (videoPath, imagePath, second) => {
	spawnSync(ffmpegPath(), [
		"-y",
		"-ss", second.toFixed(2),
		"-i", videoPath,
		// Full size, keeping the video's shape (upright videos get upright covers)
		"-vf", "scale='min(720,iw)':-2",
		"-frames:v", "1",
		"-q:v", "4",
		imagePath
	]);

	return fs.existsSync(imagePath) && fs.statSync(imagePath).size > 0;
};

// Writes <baseName>-0.jpg to -2.jpg into the image bucket and returns the names written
module.exports = async (videoPath, baseName) => {
	const duration = getDuration(videoPath);
	const s3 = new S3().GetSdk();
	const names = [];

	for (const [index, position] of POSITIONS.entries()) {
		const imagePath = path.join(path.dirname(videoPath), `cover-${index}.jpg`);

		if (extractFrame(videoPath, imagePath, duration * position)) {
			const name = `${baseName}-${index}.jpg`;
			await s3.putObject({
				Bucket: process.env.imageBucketName,
				Key: name,
				Body: fs.readFileSync(imagePath),
				ContentType: "image/jpeg"
			}).promise();
			names.push(name);
		}
	}

	return names;
};
