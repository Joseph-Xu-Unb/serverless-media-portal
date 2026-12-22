const test = require("node:test");
const assert = require("node:assert");
const crypto = require("crypto");
const { fake, hash, body, event, addUser, addVideo } = require("./helpers");
const { createSigner } = require("../src/utility/media-links");
const videos = require("../src/handlers/videos");
const open = require("../src/handlers/public");

const verify = link => {
	const url = new URL(link);
	const expires = Number(url.searchParams.get("Expires"));
	const signature = Buffer.from(
		url.searchParams.get("Signature").replace(/-/g, "+").replace(/_/g, "=").replace(/~/g, "/"),
		"base64"
	);
	const policy = JSON.stringify({
		Statement: [{
			Resource: `${url.origin}${url.pathname}`,
			Condition: { DateLessThan: { "AWS:EpochTime": expires } }
		}]
	});
	return { expires, isValid: crypto.verify("RSA-SHA1", Buffer.from(policy), fake.publicKey, signature) };
};

test("links are signed, expire, and cover exactly one file", () => {
	const now = () => Date.UTC(2026, 0, 1, 10, 30);
	const media = createSigner({ privateKey: fake.privateKey, keyPairId: "K1", videoDomain: "v.net", imageDomain: "i.net", now });
	const link = media.videoUrl("my holiday.mp4");
	const { expires, isValid } = verify(link);

	assert.ok(link.startsWith("https://v.net/my%20holiday.mp4?"));
	assert.ok(isValid);
	assert.strictEqual(expires, Date.UTC(2026, 0, 1, 15, 0) / 1000);
	assert.strictEqual(verify(link.replace("holiday", "other")).isValid, false);
});

test("visitors get links for public videos only", async () => {
	fake.reset();
	addVideo({ VideoHash: "pub00000000", Visibility: "public" });
	addVideo({ VideoHash: "pub11111111", Visibility: "public" });
	// Left over from the removed link-only setting: must not become public
	addVideo({ VideoHash: "shr00000000", Visibility: "shareable", Tags: ["Public"] });
	addVideo({ VideoHash: "prv00000000", Visibility: "private" });

	const feed = body(await open.listPublicVideos(event())).videos;
	assert.deepStrictEqual(feed.map(x => x.VideoHash), ["pub00000000", "pub11111111"]);
	assert.ok(verify(feed[0].VideoUrl).isValid);

	const bySharedLink = async videoHash => body(await open.getSharedVideo(event({ query: { videoHash } })));
	assert.ok(verify((await bySharedLink("pub00000000")).video.CoverUrl).isValid);
	assert.strictEqual((await bySharedLink("shr00000000")).success, false);
	const refused = await bySharedLink("prv00000000");
	assert.strictEqual(refused.success, false);
	assert.strictEqual(JSON.stringify(refused).includes("Signature"), false);
});

test("a private video gives no link to a member without permission", async () => {
	fake.reset();
	const member = addUser({ UserHash: hash("a"), DisplayName: "Ann", Tags: ["Member"] });
	addVideo({ VideoHash: "prv00000000", Visibility: "private", Tags: ["Family"] });

	const res = body(await videos.getVideo(event({ user: member, query: { videoHash: "prv00000000" } })));
	assert.strictEqual(res.success, false);
	assert.strictEqual(JSON.stringify(res).includes("Signature"), false);
});
