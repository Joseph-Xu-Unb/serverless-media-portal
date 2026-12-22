// Clicks through the site in a phone-sized browser, the way the people using it would
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { spawnSync } = require("child_process");
const { chromium, devices } = require("playwright");
const { fake, start, errors, SITE } = require("./server");

const bcrypt = require(path.join(__dirname, "../frontend/node_modules/bcryptjs"));
const SHOTS = path.join(__dirname, "shots");
const say = line => process.stdout.write(line + "\n");
const results = [];
const pageErrors = [];

(async () => {
	fs.mkdirSync(SHOTS, { recursive: true });
	const clip = path.join(SHOTS, "clip.mp4");
	spawnSync("ffmpeg", ["-y", "-f", "lavfi", "-i", "testsrc=size=360x640:rate=15:duration=4", "-f", "lavfi", "-i", "sine=duration=4", "-c:v", "libvpx-vp9", "-deadline", "realtime", "-c:a", "libopus", "-shortest", clip]);
	const silent = path.join(SHOTS, "silent.mp4");
	spawnSync("ffmpeg", ["-y", "-f", "lavfi", "-i", "testsrc2=size=360x640:rate=15:duration=4", "-c:v", "libvpx-vp9", "-deadline", "realtime", silent]);

	const server = await start();
	const adminHash = bcrypt.hashSync("owner/ownerpassword", "$2a$10$yGsdhh0HUIWMoECia9IcLe");
	fake.table("users").set(adminHash, { UserHash: adminHash, UserId: "owner-id", DisplayName: "Owner", Tags: ["Admin"] });

	const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
	const people = {};
	const person = async (name, extra = {}) => {
		const context = await browser.newContext({ ...devices["iPhone 13"], defaultBrowserType: undefined, ...extra });
		await context.route(/^https:\/\/(v|i)\.example\.net\//, route => {
			const url = new URL(route.request().url());
			const bucket = url.host.startsWith("v") ? "video-bucket" : "image-bucket";
			const object = fake.state.objects[`${bucket}/${decodeURIComponent(url.pathname.slice(1))}`];
			if (!url.searchParams.get("Signature")) return route.fulfill({ status: 403 });
			if (!object || !object.body) return route.fulfill({ status: 404 });
			return route.fulfill({ body: object.body, contentType: bucket === "video-bucket" ? "video/mp4" : "image/jpeg" });
		});
		const page = await context.newPage();
		page.setDefaultTimeout(15000);
		page.seen = [];
		page.on("pageerror", e => pageErrors.push(`${name} at ${new URL(page.url()).pathname}: ${e.message}`));
		page.on("console", m => m.type() === "error" && pageErrors.push(`${name} at ${new URL(page.url()).pathname}: ${m.text().slice(0, 160)}`));
		page.on("response", async r => r.url().includes("/dev/") && page.seen.push(await r.text().catch(() => "")));
		people[name] = page;
		return page;
	};

	const step = async (title, page, work) => {
		try {
			await work(page);
			results.push(true);
			say(`PASS ${title}`);
		} catch (e) {
			results.push(false);
			say(`FAIL ${title}: ${e.message.split("\n").slice(0, 3).join(" ")}`);
			say(`     page text: ${(await page.textContent("body").catch(() => "")).replace(/\s+/g, " ").slice(0, 200)}`);
		}
		await page.screenshot({ path: `${SHOTS}/${String(results.length).padStart(2, "0")}.png` }).catch(() => {});
	};

	// The feed holds several videos, so clicks are aimed at one video's screen
	const slide = (page, title) => page.locator("section").filter({ hasText: title });
	const see = (page, text) => page.getByText(text).first().waitFor();
	const go = (page, route) => page.goto(SITE + route);
	const signUp = async (page, name) => {
		await go(page, "/");
		await page.getByRole("button", { name: "Sign up", exact: true }).click();
		await page.getByLabel("Username", { exact: true }).fill(name);
		await page.getByLabel("Email", { exact: true }).fill(`${name.toLowerCase()}@example.com`);
		await page.getByLabel("Password", { exact: true }).fill("a-long-password");
		await page.getByText("I accept the").locator("..").locator("input").check();
		await page.getByRole("button", { name: "Create account" }).click();
		await page.getByRole("button", { name: "Sign Out" }).waitFor();
	};
	const videoList = () => [...fake.table("videos").values()];
	const userNamed = name => [...fake.table("users").values()].find(x => x.DisplayName === name);
	const playing = async page => {
		await page.waitForFunction(() => [...document.querySelectorAll("video")].some(v => !v.paused && v.currentTime > 0.3));
	};
	const post = async (page, file, caption, visibility) => {
		await go(page, "/post");
		await page.locator("input[type=file]").setInputFiles(file);
		await page.getByPlaceholder("Write a caption…").fill(caption);
		await page.locator("#visibility").selectOption(visibility);
		await page.getByRole("button", { name: "Post", exact: true }).click();
		await see(page, "Your video is ready.");
	};

	const ann = await person("Ann");
	const bob = await person("Bob");
	const visitor = await person("visitor");
	const owner = await person("owner");
	await ann.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: SITE });
	let shared;
	let hidden;

	await step("a new person can sign up", ann, async page => signUp(page, "Ann"));

	await step("posting is blocked until the email is confirmed, then allowed", ann, async page => {
		await go(page, "/post");
		await page.getByRole("button", { name: "Send the confirmation email" }).click();
		await see(page, "Sent. Check your inbox.");
		const mail = fake.state.calls.filter(x => x[0] === "sendEmail").pop();
		const token = /token=([A-Za-z0-9]+)/.exec(JSON.stringify(mail[1]))[1];
		await go(page, `/verify?token=${token}`);
		await page.getByRole("button", { name: "Confirm my email address" }).click();
		await see(page, "Your email is confirmed");
	});

	await step("a member posts a public video and picks a cover", ann, async page => {
		await post(page, clip, "River walk", "public");
		await page.getByRole("button", { name: "Cover 2" }).click();
		await page.waitForTimeout(500);
		shared = videoList().find(x => x.Description === "River walk").VideoHash;
		assert.strictEqual(fake.table("videos").get(shared).ThumbnailName, `${shared}-1.jpg`);
	});

	await step("a member posts a private video with no sound", ann, async page => {
		await post(page, silent, "Just for me", "private");
		hidden = videoList().find(x => x.Description === "Just for me").VideoHash;
	});

	await step("the third video of the day is refused", ann, async page => {
		await go(page, "/post");
		await see(page, "posted your videos for today");
	});

	await step("a visitor can watch a forwarded public video", visitor, async page => {
		await go(page, `/v/${shared}`);
		await see(page, "River walk");
		await playing(page);
		await slide(page, "River walk").getByRole("button", { name: "Like" }).click();
		await see(page, "Log in or sign up (top left)");
	});

	await step("a visitor cannot open a private video", visitor, async page => {
		await go(page, `/v/${hidden}`);
		await see(page, "private or no longer available");
	});

	await step("a visitor sees only public videos on a profile", visitor, async page => {
		await go(page, `/u/${userNamed("Ann").UserId}`);
		await page.locator("img[alt='River walk']").waitFor();
		assert.strictEqual(await page.locator("img[alt='Just for me']").count(), 0);
	});

	await step("the forwarded link has a title and cover for chat previews", visitor, async () => {
		const html = await (await fetch(`${SITE}/dev/share?videoHash=${shared}`)).text();
		assert.match(html, /og:title" content="River walk"/);
		assert.match(html, /og:image" content="https:\/\/i\.example\.net\//);
		const privateRes = await fetch(`${SITE}/dev/share?videoHash=${hidden}`, { redirect: "manual" });
		assert.strictEqual(privateRes.status, 302);
	});

	await step("another member signs up, likes and comments", bob, async page => {
		await signUp(page, "Bob");
		await go(page, `/v/${shared}`);
		await playing(page);
		await slide(page, "River walk").getByRole("button", { name: "Like" }).click();
		await slide(page, "River walk").getByRole("button", { name: "Comments" }).click();
		await page.getByPlaceholder("Add a comment…").fill("Lovely evening");
		await page.getByRole("button", { name: "Post", exact: true }).click();
		await see(page, "Lovely evening");
		assert.strictEqual(fake.table("videos").get(shared).Likes.length, 1);
		assert.strictEqual(fake.table("videos").get(shared).Comments.length, 1);
	});

	await step("another member can report but not manage", bob, async page => {
		await go(page, `/v/${shared}`);
		page.once("dialog", dialog => dialog.accept("Test report"));
		await slide(page, "River walk").getByRole("button", { name: /Report/ }).click();
		await see(page, "The site owner will take a look");
		assert.strictEqual(await slide(page, "River walk").getByRole("button", { name: /public$/ }).count(), 0);
		await go(page, `/v/${hidden}`);
		await see(page, "private or no longer available");
	});

	await step("share copies the link", ann, async page => {
		await go(page, `/v/${shared}`);
		await slide(page, "River walk").getByRole("button", { name: /Share/ }).click();
		await see(page, "Link copied");
		assert.strictEqual(await page.evaluate(() => navigator.clipboard.readText()), `${SITE}/v/${shared}`);
	});

	await step("inside WeChat, share points to the menu", visitor, async () => {
		const wechat = await person("WeChat", { userAgent: devices["iPhone 13"].userAgent + " MicroMessenger/8.0.40" });
		await go(wechat, `/v/${shared}`);
		await slide(wechat, "River walk").getByRole("button", { name: /Share/ }).click();
		await see(wechat, "at the top right to forward");
	});

	await step("the owner of a video can make it private and public again", ann, async page => {
		await go(page, `/v/${shared}`);
		await slide(page, "River walk").getByRole("button", { name: /public$/ }).click();
		await page.getByRole("button", { name: /🔒 Private/ }).click();
		await slide(page, "River walk").getByRole("button", { name: /private$/ }).waitFor();
		assert.strictEqual(fake.table("videos").get(shared).Visibility, "private");
		await go(visitor, `/v/${shared}`);
		await see(visitor, "private or no longer available");
		await slide(page, "River walk").getByRole("button", { name: /private$/ }).click();
		await page.getByRole("button", { name: /🌍 Public/ }).click();
		await slide(page, "River walk").getByRole("button", { name: /public$/ }).waitFor();
		await go(visitor, `/v/${shared}`);
		await see(visitor, "River walk");
	});

	await step("a member can edit their profile", ann, async page => {
		await go(page, "/u/me");
		await page.getByRole("button", { name: "Edit profile" }).click();
		await page.getByPlaceholder("About you").fill("Walks and food");
		await page.getByRole("button", { name: "Save" }).click();
		await see(page, "Walks and food");
		await page.getByRole("button", { name: /^Manage/ }).first().click();
		await page.waitForTimeout(500);
	});

	await step("the home page and watch page still work for a member", bob, async page => {
		await go(page, "/");
		await see(page, "River walk");
		assert.strictEqual(await page.getByText("Just for me").count(), 0, "a private video is on another member's home page");
		await go(page, `/watch/${shared}`);
		await see(page, "River walk");
		await page.locator("video").first().waitFor();
	});

	await step("the admin sees the report and can hide and restore the video", owner, async page => {
		await go(page, "/");
		await page.getByLabel("Username or email").fill("Owner");
		await page.getByLabel("Password", { exact: true }).fill("ownerpassword");
		await page.locator("button[type=submit]").click();
		await page.getByRole("button", { name: "Sign Out" }).waitFor();
		await go(page, "/moderation");
		await see(page, "Test report");
		await page.getByRole("button", { name: /^Hide/ }).first().click();
		await see(page, "Hidden");
		await go(visitor, `/v/${shared}`);
		await see(visitor, "private or no longer available");
		await page.getByRole("button", { name: /^Unhide/ }).first().click();
		await page.waitForTimeout(800);
		await go(visitor, `/v/${shared}`);
		await see(visitor, "River walk");
	});

	await step("the admin's settings page still works", owner, async page => {
		await go(page, "/settings");
		await page.getByRole("cell", { name: "Bob", exact: true }).waitFor();
	});

	await step("nobody else's login code ever reached another person", bob, async () => {
		for (const [name, page] of Object.entries(people)) {
			if (name === "owner") continue;
			for (const other of fake.table("users").values()) {
				if (other.DisplayName !== name) {
					assert.ok(!page.seen.some(x => x.includes(other.UserHash)), `${other.DisplayName}'s login reached ${name}`);
				}
			}
		}
	});

	await browser.close();
	server.close();
	say(`\n${results.filter(Boolean).length} of ${results.length} steps passed`);
	say(`Server-side errors: ${errors.length}`);
	errors.slice(0, 20).forEach(x => say(`  ${x}`));
	say(`Browser errors and warnings logged as errors: ${pageErrors.length}`);
	[...new Set(pageErrors)].slice(0, 40).forEach(x => say(`  ${x}`));
	process.exit(results.every(Boolean) && !errors.length ? 0 : 1);
})();
