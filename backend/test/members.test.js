const test = require("node:test");
const assert = require("node:assert");
const { fake, hash, body, event, addUser, addVideo } = require("./helpers");
const videos = require("../src/handlers/videos");
const users = require("../src/handlers/users");
const open = require("../src/handlers/public");
const authorization = require("../src/handlers/authorization");
const assignOwners = require("../src/use-cases/misc/assign-owners");

const setup = () => {
	fake.reset();
	return {
		admin: addUser({ UserHash: hash("a"), UserId: "admin1", DisplayName: "Owner", Tags: ["Admin"] }),
		ann: addUser({ UserHash: hash("b"), UserId: "ann", DisplayName: "Ann", Tags: ["Member"], EmailVerified: true }),
		bob: addUser({ UserHash: hash("c"), UserId: "bob", DisplayName: "Bob", Tags: ["Member"], EmailVerified: true })
	};
};

const call = async (handler, user, data, query) => body(await handler(event({ user, data, query })));

const post = async (user, extra = {}, size = 1000) => {
	const form = await call(videos.createUpload, user, { formData: { fileName: "a.mp4", fileSize: size } });
	if (!form.success) {
		return form;
	}
	fake.state.objects[`upload-bucket/${form.uploadKey}`] = { size };
	return call(videos.addVideo, user, {
		formData: { uploadKey: form.uploadKey, Description: "Sunset", VideoDate: "2026-03-03", Visibility: "public", ...extra }
	});
};

const feed = async () => body(await open.listPublicVideos(event())).videos.map(x => x.VideoHash);
const stored = hashOfVideo => fake.table("videos").get(hashOfVideo);
const markReady = id => Object.assign(stored(id), { Status: "ready", Duration: 3 });

test("a member's public video waits for admin review before appearing in the feed", async () => {
	const { admin, ann, bob } = setup();
	const { VideoHash } = await post(ann, { Tags: ["Admin"] });
	assert.deepStrictEqual(await feed(), [], "not while converting");
	markReady(VideoHash);

	assert.strictEqual(stored(VideoHash).OwnerId, "ann");
	assert.deepStrictEqual(stored(VideoHash).Tags, []);
	assert.strictEqual(stored(VideoHash).ReviewStatus, "pending");
	assert.deepStrictEqual(await feed(), [], "hidden while pending review");
	assert.strictEqual((await call(videos.getVideo, ann, null, { videoHash: VideoHash })).success, true, "owner can preview");
	assert.strictEqual((await call(videos.getVideo, admin, null, { videoHash: VideoHash })).success, true, "admin can preview");
	assert.strictEqual((await call(videos.getVideo, bob, null, { videoHash: VideoHash })).success, false, "other members cannot view yet");

	const modList = await call(videos.listModeration, admin);
	assert.ok(modList.videos.some(v => v.VideoHash === VideoHash && v.ReviewStatus === "pending"));

	await call(videos.moderateVideo, admin, { VideoHash, Action: "reject", Reason: "Blurry" });
	assert.strictEqual(stored(VideoHash).ReviewStatus, "rejected");
	assert.strictEqual(stored(VideoHash).ReviewNote, "Blurry");
	assert.deepStrictEqual(await feed(), [], "stays hidden when rejected");

	await call(videos.moderateVideo, admin, { VideoHash, Action: "approve" });
	assert.strictEqual(stored(VideoHash).ReviewStatus, "approved");
	assert.deepStrictEqual(await feed(), [VideoHash], "visible once approved");
});

test("a private video is for its owner and the admin only", async () => {
	const { admin, ann, bob } = setup();
	const { VideoHash } = await post(ann, { Visibility: "private" });
	markReady(VideoHash);
	const see = async user => (await call(videos.getVideo, user, null, { videoHash: VideoHash })).success;

	assert.strictEqual(await see(ann), true);
	assert.strictEqual(await see(admin), true);
	assert.strictEqual(await see(bob), false);
});

test("members can't change each other's videos", async () => {
	const { ann, bob } = setup();
	const { VideoHash } = await post(ann);
	markReady(VideoHash);

	const attempts = [
		call(videos.editVideo, bob, { video: { VideoHash, Title: "Hacked", VideoDate: "2026-01-01" } }),
		call(videos.setVisibility, bob, { VideoHash, Visibility: "public" }),
		call(videos.deleteVideo, bob, null, { videoHash: VideoHash })
	];
	for (const attempt of await Promise.all(attempts)) {
		assert.strictEqual(attempt.success, false);
	}
	assert.strictEqual(stored(VideoHash).Title, "Sunset");

	assert.strictEqual((await call(videos.deleteVideo, ann, null, { videoHash: VideoHash })).success, true);
	assert.strictEqual(stored(VideoHash), undefined);
});

test("members get two videos a day, 50 MB each, without verifying email", async () => {
	const { admin, ann, bob } = setup();

	assert.match((await post(ann, {}, 51 * 1024 * 1024)).message, /too big/);
	assert.strictEqual((await post(ann)).success, true);
	assert.strictEqual((await post(ann)).success, true);
	assert.strictEqual((await post(ann)).success, false);
	assert.strictEqual((await post({ ...bob, EmailVerified: false })).success, true);
	for (let x = 0; x < 3; x += 1) {
		assert.strictEqual((await post(admin, {}, 100 * 1024 * 1024)).success, true);
	}
});

test("a form issued for one person can't be used by another", async () => {
	const { ann, bob } = setup();
	const form = await call(videos.createUpload, ann, { formData: { fileName: "a.mp4" } });
	fake.state.objects[`upload-bucket/${form.uploadKey}`] = { size: 10 };

	const res = await call(videos.addVideo, bob, { formData: { uploadKey: form.uploadKey, VideoDate: "2026-01-01" } });
	assert.strictEqual(res.success, false);
});

test("hiding and blocking take videos down", async () => {
	const { admin, ann } = setup();
	addVideo({ VideoHash: "ann00000000", OwnerId: "ann", Visibility: "public" });

	await call(videos.moderateVideo, admin, { VideoHash: "ann00000000", Action: "hide" });
	assert.deepStrictEqual(await feed(), []);
	await call(videos.moderateVideo, admin, { VideoHash: "ann00000000", Action: "unhide" });
	assert.strictEqual((await feed()).length, 1);

	await call(users.setUserStatus, admin, { UserId: "ann", Blocked: true });
	assert.deepStrictEqual(await feed(), []);
	const policy = await new Promise(resolve => authorization.authorizeUser(
		{ headers: { Authorization: ann.UserHash }, methodArn: "arn" },
		{},
		resolve
	).then(x => x && resolve(x)));
	assert.strictEqual(policy, "Unauthorized");
});

test("reports reach the admin without exposing logins", async () => {
	const { admin, bob } = setup();
	addVideo({ VideoHash: "ann00000000", OwnerId: "ann", Visibility: "public" });
	await call(videos.reportVideo, bob, { VideoHash: "ann00000000", Reason: "spam" });
	await call(videos.reportVideo, bob, { VideoHash: "ann00000000", Reason: "spam again" });

	const res = await videos.listModeration(event({ user: admin }));
	assert.strictEqual(body(res).videos[0].Reports.length, 1);
	assert.strictEqual(res.body.includes("yGsdhh0"), false);
	const asViewer = await videos.getVideo(event({ user: bob, query: { videoHash: "ann00000000" } }));
	assert.strictEqual(asViewer.body.includes("Reports"), false);
});

test("sign-up needs the terms, sends a confirmation email, and is rate limited", async () => {
	fake.reset();
	const register = (letter, extra = {}) => open.register(event({
		data: {
			formData: {
				UserHash: hash(letter), EmailHash: hash(letter.toUpperCase()),
				DisplayName: `user${letter}`, Email: `${letter}@example.net`, AcceptedTerms: true, ...extra
			}
		}
	})).then(body);

	assert.strictEqual((await register("z", { AcceptedTerms: false })).success, false);
	assert.strictEqual((await register("a")).success, true);
	const email = fake.state.calls.find(x => x[0] === "sendEmail")[1];
	const token = email.Message.Body.Text.Data.match(/token=(\w+)/)[1];
	assert.strictEqual(fake.table("users").get(hash("a")).EmailVerified, false);

	assert.strictEqual(body(await open.loginWithEmail(event({ data: { EmailHash: hash("A") } }))).success, false, "unverified cannot log in");

	assert.strictEqual(body(await open.verifyEmail(event({ data: { token } }))).success, true);
	assert.strictEqual(fake.table("users").get(hash("a")).EmailVerified, true);
	assert.strictEqual(body(await open.loginWithEmail(event({ data: { EmailHash: hash("A") } }))).success, true, "verified can log in");
	assert.strictEqual(body(await open.verifyEmail(event({ data: { token } }))).success, false, "works once");

	for (const letter of ["b", "c", "d"]) {
		await register(letter);
	}
	assert.match((await register("e")).message, /Too many/);
});

test("repeated unknown logins from one address are cut off", async () => {
	const { ann } = setup();
	const attempt = login => new Promise(resolve => {
		authorization.authorizeUser(
			{ headers: { authorization: login }, methodArn: "arn", requestContext: { identity: { sourceIp: "9.9.9.9" } } },
			{},
			resolve
		).then(x => x && resolve(x));
	});

	assert.notStrictEqual(await attempt(ann.UserHash), "Unauthorized");
	for (let x = 0; x < 30; x += 1) {
		await attempt(hash("z"));
	}
	assert.strictEqual(await attempt(ann.UserHash), "Unauthorized");
});

test("existing users get an ID and existing videos go to the real admin", async () => {
	fake.reset();
	addUser({ UserHash: hash("t"), DisplayName: "Temporary Admin User", Tags: ["Admin"] });
	addUser({ UserHash: hash("j"), DisplayName: "Zed", Tags: ["Admin"] });
	addVideo({ VideoHash: "old00000000" });

	await assignOwners();
	const zed = fake.table("users").get(hash("j"));
	assert.ok(zed.UserId);
	assert.strictEqual(stored("old00000000").OwnerId, zed.UserId);
});

test("only the owner chooses a cover, from the three frames", async () => {
	const { ann, bob } = setup();
	addVideo({ VideoHash: "ann00000000", OwnerId: "ann", Visibility: "public" });
	fake.state.objects["image-bucket/ann00000000-2.jpg"] = { size: 1 };
	const choose = (user, Index) => call(videos.setCover, user, { VideoHash: "ann00000000", Index });

	assert.strictEqual((await choose(bob, 2)).success, false);
	assert.strictEqual((await choose(ann, "../x")).success, false);
	assert.strictEqual((await choose(ann, 2)).success, true);
	assert.strictEqual(stored("ann00000000").ThumbnailName, "ann00000000-2.jpg");
});

test("a profile shows each viewer only what they may watch", async () => {
	const { ann, bob } = setup();
	addVideo({ VideoHash: "pub00000000", OwnerId: "ann", Visibility: "public" });
	addVideo({ VideoHash: "prv00000000", OwnerId: "ann", Visibility: "private" });
	addVideo({ VideoHash: "new00000000", OwnerId: "ann", Visibility: "public", Status: "processing", Duration: 0 });
	const ids = res => res.videos.map(x => x.VideoHash).sort();

	assert.deepStrictEqual(ids(body(await open.getPublicProfile(event({ query: { userId: "ann" } })))), ["pub00000000"]);
	assert.deepStrictEqual(ids(await call(users.getProfile, bob, null, { userId: "ann" })), ["pub00000000"]);
	assert.deepStrictEqual(ids(await call(users.getProfile, ann, null, {})), ["new00000000", "prv00000000", "pub00000000"]);
	const raw = (await open.getPublicProfile(event({ query: { userId: "ann" } }))).body;
	assert.strictEqual(raw.includes("yGsdhh0"), false);
});

test("a profile photo must be the member's own upload", async () => {
	const { ann } = setup();
	fake.state.objects["image-bucket/avatars/bob-abcdefgh.jpg"] = { size: 1 };

	assert.strictEqual((await call(users.updateProfile, ann, { PhotoKey: "avatars/bob-abcdefgh.jpg" })).success, false);
	const upload = await call(users.createPhotoUpload, ann, { ContentType: "image/jpeg" });
	fake.state.objects[`image-bucket/${upload.photoKey}`] = { size: 1 };
	assert.strictEqual((await call(users.updateProfile, ann, { PhotoKey: upload.photoKey, Bio: "Hi" })).success, true);
	assert.strictEqual(fake.table("users").get(ann.UserHash).Bio, "Hi");
});

test("a like arriving with a hide can't undo it", async () => {
	const { admin, bob } = setup();
	addVideo({ VideoHash: "ann00000000", OwnerId: "ann", Visibility: "public" });

	await Promise.all([
		call(videos.toggleLike, bob, { VideoHash: "ann00000000", Liked: true }),
		call(videos.moderateVideo, admin, { VideoHash: "ann00000000", Action: "hide" })
	]);
	assert.strictEqual(stored("ann00000000").Hidden, true);
});

test("saving a stale copy is refused and a deleted video stays deleted", async () => {
	setup();
	const VideoDao = require("../src/persistence/daos/VideoDao");
	addVideo({ VideoHash: "ann00000000" });
	const first = await VideoDao.GetVideo("ann00000000");
	const second = await VideoDao.GetVideo("ann00000000");

	await VideoDao.AddVideo(first);
	await assert.rejects(VideoDao.AddVideo(second));
	await VideoDao.DeleteVideo("ann00000000");
	await assert.rejects(VideoDao.AddVideo(first));
});

test("an upload can't be used a second time, and text fields must be text", async () => {
	const { admin, ann } = setup();
	const form = await call(videos.createUpload, ann, { formData: { fileName: "a.mp4" } });
	const send = () => call(videos.addVideo, ann, { formData: { uploadKey: form.uploadKey, VideoDate: "2026-01-01" } });
	fake.state.objects[`upload-bucket/${form.uploadKey}`] = { size: 10 };
	const { VideoHash } = await send();
	await call(videos.deleteVideo, ann, null, { videoHash: VideoHash });
	fake.state.objects[`upload-bucket/${form.uploadKey}`] = { size: 10 };
	assert.strictEqual((await send()).success, false);

	addVideo({ VideoHash: "ann00000000", OwnerId: "ann" });
	for (const change of [{ Title: { x: 1 } }, { VideoDate: "Buy this 2020" }, { Description: ["x"] }]) {
		const video = { VideoHash: "ann00000000", Title: "t", VideoDate: "2026-01-01", ...change };
		assert.strictEqual((await call(videos.editVideo, admin, { video })).success, false);
	}
});

test("members can subscribe to channels and see their videos in subscriptions", async () => {
	const { ann, bob } = setup();
	addVideo({ VideoHash: "ann00000000", OwnerId: "ann", Visibility: "public" });
	addVideo({ VideoHash: "prv00000000", OwnerId: "ann", Visibility: "private" });

	assert.strictEqual((await call(users.toggleSubscription, bob, { TargetUserId: "bob", Subscribed: true })).success, false);

	const subRes = await call(users.toggleSubscription, bob, { TargetUserId: "ann", Subscribed: true });
	assert.strictEqual(subRes.success, true);
	assert.strictEqual(subRes.Subscribed, true);

	const updatedBob = fake.table("users").get(bob.UserHash);
	const listRes = await call(users.listSubscriptions, updatedBob);
	assert.strictEqual(listRes.success, true);
	assert.deepStrictEqual(listRes.channels.map(c => c.UserId), ["ann"]);
	assert.deepStrictEqual(listRes.videos.map(v => v.VideoHash), ["ann00000000"]);
	assert.strictEqual(listRes.videos[0].IsSubscribed, true);

	const unsubRes = await call(users.toggleSubscription, updatedBob, { TargetUserId: "ann", Subscribed: false });
	assert.strictEqual(unsubRes.success, true);
	assert.strictEqual(unsubRes.Subscribed, false);
});

test("members can create playlists, save viewable videos, and delete playlists", async () => {
	const { ann, bob } = setup();
	addVideo({ VideoHash: "pub00000000", OwnerId: "ann", Visibility: "public" });
	addVideo({ VideoHash: "prv00000000", OwnerId: "ann", Visibility: "private" });

	const created = await call(users.createPlaylist, bob, { Name: "My Favorites", VideoHash: "pub00000000" });
	assert.strictEqual(created.success, true);
	const plId = created.playlist.PlaylistId;
	assert.deepStrictEqual(created.playlist.VideoHashes, ["pub00000000"]);

	// Cannot add someone else's private video
	const denied = await call(users.togglePlaylistVideo, bob, { PlaylistId: plId, VideoHash: "prv00000000", Included: true });
	assert.strictEqual(denied.success, false);

	const listed = await call(users.listPlaylists, bob);
	assert.strictEqual(listed.success, true);
	assert.strictEqual(listed.playlists.length, 1);
	assert.deepStrictEqual(listed.playlists[0].VideoHashes, ["pub00000000"]);

	const removedVid = await call(users.togglePlaylistVideo, bob, { PlaylistId: plId, VideoHash: "pub00000000", Included: false });
	assert.strictEqual(removedVid.success, true);
	assert.deepStrictEqual(removedVid.playlist.VideoHashes, []);

	const deleted = await call(users.deletePlaylist, bob, { PlaylistId: plId });
	assert.strictEqual(deleted.success, true);
	assert.strictEqual((await call(users.listPlaylists, bob)).playlists.length, 0);
});

test("listManageableVideos gives members their own videos and admins all videos", async () => {
	const { admin, ann, bob } = setup();
	addVideo({ VideoHash: "ann00000000", OwnerId: "ann", Visibility: "private", Status: "processing" });
	addVideo({ VideoHash: "bob00000000", OwnerId: "bob", Visibility: "public" });

	const annVideos = (await call(videos.listManageableVideos, ann)).videos.map(v => v.VideoHash);
	assert.deepStrictEqual(annVideos, ["ann00000000"]);

	const adminVideos = (await call(videos.listManageableVideos, admin)).videos.map(v => v.VideoHash).sort();
	assert.deepStrictEqual(adminVideos, ["ann00000000", "bob00000000"]);
});

test("admins receive notifications for pending reviews and reports, members see their review status", async () => {
	const { admin, ann } = setup();
	const { VideoHash } = await post(ann);
	markReady(VideoHash);

	const adminNotifs = await call(users.getNotifications, admin);
	assert.strictEqual(adminNotifs.success, true);
	assert.strictEqual(adminNotifs.unreadCount, 1);
	assert.strictEqual(adminNotifs.notifications[0].Type, "pending_review");
	assert.strictEqual(adminNotifs.notifications[0].VideoHash, VideoHash);

	const annNotifs = await call(users.getNotifications, ann);
	assert.strictEqual(annNotifs.unreadCount, 1);
	assert.strictEqual(annNotifs.notifications[0].Type, "my_pending");

	await call(videos.moderateVideo, admin, { VideoHash, Action: "approve" });
	assert.strictEqual((await call(users.getNotifications, admin)).unreadCount, 0);
});
