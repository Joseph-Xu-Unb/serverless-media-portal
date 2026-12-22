const crypto = require("crypto");
const getPrivateKey = require("../persistence/storage/Ssm");

// The video and cover buckets are private. These links are the only way in, and they expire.
const LINK_LIFETIME_SECONDS = 4 * 60 * 60;

// CloudFront's variant of base64
const toCloudFrontBase64 = buffer => buffer.toString("base64")
	.replace(/\+/g, "-")
	.replace(/=/g, "_")
	.replace(/\//g, "~");

const createSigner = ({ privateKey, keyPairId, videoDomain, imageDomain, now = Date.now }) => {
	// Rounded up to the hour, so a link stays the same for a while and the browser can cache it
	const expiry = lifetime => Math.ceil((Math.floor(now() / 1000) + lifetime) / 3600) * 3600;

	const sign = (domain, name, lifetime = LINK_LIFETIME_SECONDS) => {
		if (!name) {
			return undefined;
		}

		const url = `https://${domain}/${String(name).split("/").map(encodeURIComponent).join("/")}`;
		const expires = expiry(lifetime);
		const policy = JSON.stringify({
			Statement: [{ Resource: url, Condition: { DateLessThan: { "AWS:EpochTime": expires } } }]
		});
		const signature = toCloudFrontBase64(crypto.sign("RSA-SHA1", Buffer.from(policy), privateKey));

		return `${url}?Expires=${expires}&Signature=${signature}&Key-Pair-Id=${keyPairId}`;
	};

	return {
		videoUrl: (name, lifetime) => sign(videoDomain, name, lifetime),
		imageUrl: (name, lifetime) => sign(imageDomain, name, lifetime)
	};
};

const getMedia = async () => createSigner({
	privateKey: await getPrivateKey(process.env.cloudfrontPrivateKeyParameter),
	keyPairId: process.env.cloudfrontKeyPairId,
	videoDomain: process.env.videoCloudfrontDomain,
	imageDomain: process.env.imageCloudfrontDomain
});

module.exports = { createSigner, getMedia, LINK_LIFETIME_SECONDS };
