const VideoDao = require("../../persistence/daos/VideoDao");
const S3 = require("../../persistence/storage/S3");

const coverNames = fileName => [0, 1, 2].map(x => `${fileName.replace(/\.mp4$/, "")}-${x}.jpg`);

module.exports = async video => {
	const s3 = new S3();
	const videoFiles = [video.VideoFileName, video.OriginalFileName].filter(Boolean);
	const images = new Set([video.ThumbnailName, ...videoFiles.flatMap(coverNames)]);

	await VideoDao.DeleteVideo(video.VideoHash);
	await Promise.allSettled([
		...videoFiles.map(x => s3.Delete(process.env.videoBucketName, x)),
		...[...images].map(x => s3.Delete(process.env.imageBucketName, x)),
		...(video.SourceKey ? [s3.Delete(process.env.uploadBucketName, video.SourceKey)] : [])
	]);
};
