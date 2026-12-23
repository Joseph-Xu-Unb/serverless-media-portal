const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const S3 = require("../../persistence/storage/S3");
const changeVideo = require("../../application/videos/change-video");
const getVideo = require("../../application/videos/get-video");
const generateThumbnailsFromVideo = require("../../application/misc/thumbnail-generation/generate-thumbnails-from-video");

const ffmpegPath = () => process.env.ffmpegPath || "/opt/bin/ffmpeg";
const ffprobePath = () => process.env.ffprobePath || "/opt/bin/ffprobe";

const getDurationSeconds = videoPath => {
	const res = spawnSync(ffprobePath(), [
		"-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", videoPath
	]);
	const seconds = Number(String(res.stdout || "").trim()) || 0;
	return seconds ? Math.max(1, Math.round(seconds)) : 1;
};

const downloadToFile = (s3, bucket, key, destPath) => new Promise((resolve, reject) => {
	const out = fs.createWriteStream(destPath);
	s3.getObject({ Bucket: bucket, Key: key })
		.createReadStream()
		.on("error", reject)
		.pipe(out)
		.on("error", reject)
		.on("finish", resolve);
});

module.exports = async ({ videoHash, uploadKey }) => {
	const video = videoHash && await getVideo(videoHash);
	if (!video || video.Status === "ready") {
		return;
	}

	const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "smp-convert-"));
	const ext = path.extname(uploadKey || ".mp4") || ".mp4";
	const inputPath = path.join(workDir, `input${ext}`);
	const outputPath = path.join(workDir, `${videoHash}.mp4`);
	const s3 = new S3().GetSdk();

	try {
		await downloadToFile(s3, process.env.uploadBucketName, uploadKey, inputPath);

		const res = spawnSync(ffmpegPath(), [
			"-y",
			"-i", inputPath,
			"-vf", "scale='min(1280,iw)':'min(1280,ih)':force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2",
			"-c:v", "libx264",
			"-preset", "veryfast",
			"-crf", "23",
			"-pix_fmt", "yuv420p",
			"-c:a", "aac",
			"-b:a", "96k",
			"-movflags", "+faststart",
			outputPath
		], { encoding: "utf8" });

		if (res.status !== 0 || !fs.existsSync(outputPath) || fs.statSync(outputPath).size === 0) {
			throw new Error(`ffmpeg failed (${res.status}): ${(res.stderr || "").slice(-500)}`);
		}

		await s3.upload({
			Bucket: process.env.videoBucketName,
			Key: `${videoHash}.mp4`,
			Body: fs.createReadStream(outputPath),
			ContentType: "video/mp4"
		}).promise();

		const covers = await generateThumbnailsFromVideo(outputPath, videoHash);
		const duration = getDurationSeconds(outputPath);

		await changeVideo(videoHash, latest => (latest.Status === "ready" ? null : {
			VideoFileName: `${videoHash}.mp4`,
			ThumbnailName: covers[0] || latest.ThumbnailName,
			Duration: duration,
			Status: "ready"
		}));
	} catch (e) {
		console.error("Error in convertVideo:", e);
		await changeVideo(videoHash, () => ({ Status: "failed" }));
	} finally {
		fs.rmSync(workDir, { recursive: true, force: true });
	}
};
