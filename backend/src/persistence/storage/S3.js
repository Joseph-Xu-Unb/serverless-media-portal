const AWS = require("aws-sdk");

const UPLOAD_LINK_SECONDS = 60 * 60;

module.exports = class S3 {
	constructor() {
		this.sdk = new AWS.S3({ signatureVersion: "v4" });
	}

	GetSdk() {
		return this.sdk;
	}

	// A browser upload form. S3 itself refuses anything larger than maxBytes.
	CreateUploadForm(bucket, key, contentType, maxBytes) {
		const params = {
			Bucket: bucket,
			Expires: UPLOAD_LINK_SECONDS,
			Fields: { key, "Content-Type": contentType },
			Conditions: [["content-length-range", 1, maxBytes]]
		};

		return new Promise((resolve, reject) => {
			this.sdk.createPresignedPost(params, (error, data) => (error ? reject(error) : resolve(data)));
		});
	}

	// Undefined if there is no such file
	async GetSize(bucket, key) {
		try {
			const res = await this.sdk.headObject({ Bucket: bucket, Key: key }).promise();
			return res.ContentLength;
		} catch {
			return undefined;
		}
	}

	async Delete(bucket, key) {
		await this.sdk.deleteObject({ Bucket: bucket, Key: key }).promise();
	}
};
