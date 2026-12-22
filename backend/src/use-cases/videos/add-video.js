const addVideo = require("../../application/videos/add-video");
const getVideo = require("../../application/videos/get-video");
const VideoModel = require("../../persistence/entity-models/VideoModel");
const S3 = require("../../persistence/storage/S3");
const MediaConvert = require("../../persistence/storage/MediaConvert");

const UPLOAD_KEY = /^uploads\/([A-Za-z0-9]{11})\.(mp4|mov)$/;

// Called once the browser has finished uploading: records the video and starts converting it
module.exports = async formData => {
	const { uploadKey } = formData || {};
	const match = UPLOAD_KEY.exec(uploadKey || "");

	if (!match) {
		throw new Error("Unknown upload");
	}

	const videoHash = match[1];

	// A repeated request must not reset a video that already exists
	if (await getVideo(videoHash)) {
		return videoHash;
	}

	if (!await new S3().GetSize(process.env.uploadBucketName, uploadKey)) {
		throw new Error("The video did not finish uploading");
	}

	const video = new VideoModel({
		VideoHash: videoHash,
		Title: formData.Title,
		Description: formData.Description,
		VideoDate: formData.VideoDate,
		Tags: formData.Tags,
		Visibility: formData.Visibility,
		Duration: 0,
		VideoFileName: `${videoHash}.mp4`,
		ThumbnailName: `${videoHash}-0.jpg`,
		SourceKey: uploadKey,
		Status: "processing"
	});

	await addVideo(video);

	try {
		await MediaConvert.CreateJob({
			input: `s3://${process.env.uploadBucketName}/${uploadKey}`,
			destination: `s3://${process.env.videoBucketName}/${videoHash}`,
			metadata: { videoHash, mode: "new" }
		});
	} catch (e) {
		await addVideo(new VideoModel({ ...video, Status: "failed" }));
		throw e;
	}

	return videoHash;
};
