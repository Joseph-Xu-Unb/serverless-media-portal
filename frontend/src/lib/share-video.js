const base = process.env.PUBLIC_URL || "";
const API_GATEWAY = process.env.REACT_APP_apiGatewayUrl || "";

export const isWeChatBrowser = () => /micromessenger/i.test(navigator.userAgent || "");

// Returns the server-rendered Open Graph link so WeChat / chat apps render the video thumbnail card
export const getShareUrl = videoHash => {
	if (API_GATEWAY) {
		const normalized = API_GATEWAY.endsWith("/") ? API_GATEWAY : `${API_GATEWAY}/`;
		return `${normalized}share?videoHash=${encodeURIComponent(videoHash)}`;
	}
	return `${window.location.origin}${base}/v/${videoHash}`;
};

const upsertMeta = (attr, key, content) => {
	let el = document.head.querySelector(`meta[${attr}="${key}"]`);
	if (!el) {
		el = document.createElement("meta");
		el.setAttribute(attr, key);
		document.head.appendChild(el);
	}
	el.setAttribute("content", content || "");
};

// Keeps page metadata and an off-screen >=300px thumbnail in sync for WeChat's in-app forward menu
export const syncWeChatMeta = video => {
	if (!video) return;

	const title = video.Title || "MediaPortal";
	const description = video.Description || "点击观看视频";
	const cover = video.CoverUrl || "";

	document.title = title;
	upsertMeta("property", "og:title", title);
	upsertMeta("property", "og:description", description);
	upsertMeta("property", "og:image", cover);
	upsertMeta("property", "og:url", getShareUrl(video.VideoHash));
	upsertMeta("itemprop", "name", title);
	upsertMeta("itemprop", "description", description);
	upsertMeta("itemprop", "image", cover);

	if (cover) {
		let wrap = document.getElementById("wechat-share-thumb");
		if (!wrap) {
			wrap = document.createElement("div");
			wrap.id = "wechat-share-thumb";
			wrap.style.cssText = "position:fixed;left:-9999px;top:-9999px;width:360px;height:360px;overflow:hidden;pointer-events:none;";
			const img = document.createElement("img");
			img.width = 360;
			img.height = 360;
			img.alt = "";
			wrap.appendChild(img);
			document.body.insertBefore(wrap, document.body.firstChild);
		}
		const img = wrap.querySelector("img");
		if (img && img.src !== cover) {
			img.src = cover;
		}
	}
};
