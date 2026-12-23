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

// iPhone iOS 18+ .mov files include an extra Apple Spatial Audio (apac) track that older FFmpeg
// cannot decode, alongside a standard AAC track. Pick the first decodable audio stream explicitly.
const findDecodableAudioStream = videoPath => {
	const res = spawnSync(ffprobePath(), [
		"-v", "error",
		"-select_streams", "a",
		"-show_entries", "stream=index,codec_name",
		"-of", "json",
		videoPath
	], { encoding: "utf8" });

	try {
		const parsed = JSON.parse(res.stdout || "{}");
		const streams = Array.isArray(parsed.streams) ? parsed.streams : [];
		const usable = streams.find(s => s.codec_name && s.codec_name !== "none" && s.codec_name !== "unknown" && s.codec_name !== "apac");
		return usable ? usable.index : null;
	} catch {
		return null;
	}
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

const runFfmpeg = (inputPath, outputPath, audioStreamIndex) => {
	const args = [
		"-y",
		"-err_detect", "ignore_err",
		"-fflags", "+genpts",
		"-i", inputPath,
		"-map", "0:v:0"
	];

	if (audioStreamIndex !== null) {
		args.push("-map", `0:${audioStreamIndex}`);
	}

	args.push(
		"-vf", "scale='min(1280,iw)':'min(1280,ih)':force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2",
		"-c:v", "libx264",
		"-profile:v", "main",
		"-level", "4.0",
		"-preset", "veryfast",
		"-crf", "23",
		"-pix_fmt", "yuv420p"
	);

	if (audioStreamIndex !== null) {
		// Downmix surround (5.1/7.1) to stereo 48kHz AAC for universal mobile/WeChat playback
		args.push("-c:a", "aac", "-ac", "2", "-ar", "48000", "-b:a", "128k");
	} else {
		args.push("-an");
	}

	args.push("-max_muxing_queue_size", "1024", "-movflags", "+faststart", outputPath);

	return spawnSync(ffmpegPath(), args, { encoding: "utf8" });
};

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

		const audioIndex = findDecodableAudioStream(inputPath);
		let res = runFfmpeg(inputPath, outputPath, audioIndex);

		// If the chosen audio track still fails to decode, retry without audio so the video is never lost
		if ((res.status !== 0 || !fs.existsSync(outputPath) || fs.statSync(outputPath).size === 0) && audioIndex !== null) {
			res = runFfmpeg(inputPath, outputPath, null);
		}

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
