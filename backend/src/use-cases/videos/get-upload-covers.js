const S3 = require("../../persistence/storage/S3");

// The upload page polls this until the three cover images have been generated
module.exports = async (videoName, media) => {
	const base = String(videoName || "").replace(/\.mp4$/, "");
	const names = [0, 1, 2].map(x => `${base}-${x}.jpg`);
	const s3 = new S3();
	const exists = await Promise.all(names.map(x => s3.DoesImageExist(x)));

	return names.filter((x, i) => exists[i]).map(name => ({ name, url: media.imageUrl(name) }));
};
