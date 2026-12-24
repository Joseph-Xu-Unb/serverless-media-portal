const AWS = require("aws-sdk");
const addVideo = require("../../application/videos/add-video");
const getVideo = require("../../application/videos/get-video");
const VideoModel = require("../../persistence/entity-models/VideoModel");
const S3 = require("../../persistence/storage/S3");
const MediaConvert = require("../../persistence/storage/MediaConvert");
const Ses = require("../../persistence/storage/Ses");
const UserDao = require("../../persistence/daos/UserDao");
const LimitDao = require("../../persistence/daos/LimitDao");
const limits = require("../../utility/upload-limits");
const { consume, DAY } = require("../../utility/rate-limit");
const { isAdmin, VISIBILITIES } = require("../../utility/access");

const UPLOAD_KEY = /^uploads\/([A-Za-z0-9]+)\/([A-Za-z0-9]{11})\.(mp4|mov|m4v|mkv|webm|avi|wmv|flv|3gp|3g2|ts|m2ts|mpeg|mpg|ogv)$/;

// Called once the browser has finished uploading: records the video and starts converting it
module.exports = async (formData, user) => {
	const { uploadKey } = formData || {};
	const match = UPLOAD_KEY.exec(uploadKey || "");

	// The folder is the uploader's ID, so nobody can claim someone else's upload
	if (!match || !user.UserId || match[1] !== user.UserId) {
		throw new Error("Unknown upload");
	}

	const videoHash = match[2];

	// A repeated request must not reset a video that already exists
	if (await getVideo(videoHash)) {
		if (!admin && process.env.senderEmail) {
		try {
			const admins = (await UserDao.ListUsers()).filter(u => isAdmin(u) && u.Email);
			await Promise.all(admins.map(a => Ses.SendEmail(
				a.Email,
				`新视频待审核：${video.Title}`,
				`用户 ${user.DisplayName || "成员"} 上传了新视频《${video.Title}》，等待你的审核。\n\n前往审核：${process.env.frontendUrl}/moderation`
			)));
		} catch (notifyErr) {
			console.error("Failed to send admin review email:", notifyErr);
		}
	}

	return videoHash;
	}

	const admin = isAdmin(user);
	const s3 = new S3();
	const size = await s3.GetSize(process.env.uploadBucketName, uploadKey);

	if (!size) {
		throw new Error("The video did not finish uploading");
	}

	// An upload is used once. Otherwise a second file sent to the same place could later
	// replace a video that people are already watching.
	if (!await LimitDao.Increment(`upload-used#${videoHash}`, 1, Math.floor(Date.now() / 1000) + (7 * DAY))) {
		throw new Error("That upload has already been used. Please choose the video again.");
	}

	const caption = String(formData.Description || "").trim();
	const video = new VideoModel({
		VideoHash: videoHash,
		Title: String(formData.Title || "").trim() || caption.slice(0, 50) || `Video ${formData.VideoDate}`,
		Description: caption,
		VideoDate: formData.VideoDate,
		Tags: admin && Array.isArray(formData.Tags) ? formData.Tags : [],
		Visibility: VISIBILITIES.includes(formData.Visibility) ? formData.Visibility : "private",
		OwnerId: user.UserId,
		Duration: 0,
		VideoFileName: `${videoHash}.mp4`,
		ThumbnailName: `${videoHash}-0.jpg`,
		SourceKey: uploadKey,
		Status: "processing",
		ReviewStatus: admin ? "approved" : "pending"
	});

	// Taken last, so a mistake in the form doesn't use up one of the day's videos
	if (!admin && (size > limits.MEMBER_MAX_BYTES
		|| !await consume("upload", user.UserId, limits.MEMBER_VIDEOS_PER_DAY, DAY))) {
		await s3.Delete(process.env.uploadBucketName, uploadKey);
		throw new Error(`You can post ${limits.MEMBER_VIDEOS_PER_DAY} videos a day, up to 50 MB each`);
	}

	await addVideo(video);

	try {
		await MediaConvert.CreateJob({
			input: `s3://${process.env.uploadBucketName}/${uploadKey}`,
			destination: `s3://${process.env.videoBucketName}/${videoHash}`,
			metadata: { videoHash, mode: "new" }
		});
	} catch (e) {
		const msg = `${e && e.code ? e.code : ""} ${e && e.message ? e.message : ""}`;
		if (process.env.convertVideoFunctionName && /SubscriptionRequired|needs a subscription|AccessDenied/i.test(msg)) {
			await new AWS.Lambda().invoke({
				FunctionName: process.env.convertVideoFunctionName,
				InvocationType: "Event",
				Payload: JSON.stringify({ videoHash, uploadKey })
			}).promise();
		} else {
			await addVideo(new VideoModel({ ...video, Status: "failed" }));
			throw e;
		}
	}

	if (!admin && process.env.senderEmail) {
		try {
			const admins = (await UserDao.ListUsers()).filter(u => isAdmin(u) && u.Email);
			await Promise.all(admins.map(a => Ses.SendEmail(
				a.Email,
				`新视频待审核：${video.Title}`,
				`用户 ${user.DisplayName || "成员"} 上传了新视频《${video.Title}》，等待你的审核。\n\n前往审核：${process.env.frontendUrl}/moderation`
			)));
		} catch (notifyErr) {
			console.error("Failed to send admin review email:", notifyErr);
		}
	}

	return videoHash;
};
