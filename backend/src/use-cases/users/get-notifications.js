const VideoDao = require("../../persistence/daos/VideoDao");
const loadOwners = require("../../utility/owners");
const { isAdmin, isOwner, isReady } = require("../../utility/access");

module.exports = async (user, media) => {
	const videos = await VideoDao.ListAllVideos();
	const owners = await loadOwners();
	const admin = isAdmin(user);
	const notifications = [];

	if (admin) {
		for (const v of videos) {
			const owner = owners.get(v.OwnerId);
			const ownerName = owner ? owner.DisplayName : "成员";
			const coverUrl = isReady(v) && v.ThumbnailName ? media.imageUrl(v.ThumbnailName) : undefined;

			if (v.ReviewStatus === "pending" && v.Status !== "failed") {
				notifications.push({
					Id: `review#${v.VideoHash}`,
					Type: "pending_review",
					Title: v.Status === "processing" ? "新视频转码中（待审核）" : "新视频等待审核",
					Message: `@${ownerName} 上传了《${v.Title}》`,
					VideoHash: v.VideoHash,
					CoverUrl: coverUrl,
					CreatedOn: v.UploadedOn || v.VideoDate || "",
					Link: "/moderation",
					CanApprove: isReady(v)
				});
			}

			if (isReady(v) && Array.isArray(v.Reports) && v.Reports.length > 0) {
				notifications.push({
					Id: `report#${v.VideoHash}`,
					Type: "reported",
					Title: "收到视频举报",
					Message: `《${v.Title}》收到 ${v.Reports.length} 条举报`,
					VideoHash: v.VideoHash,
					CoverUrl: coverUrl,
					CreatedOn: v.Reports[v.Reports.length - 1].CreatedOn || v.UploadedOn || "",
					Link: "/moderation",
					CanApprove: false
				});
			}
		}
	} else {
		for (const v of videos) {
			if (!isOwner(v, user)) continue;
			const coverUrl = isReady(v) && v.ThumbnailName ? media.imageUrl(v.ThumbnailName) : undefined;

			if (v.ReviewStatus === "pending") {
				notifications.push({
					Id: `my-pending#${v.VideoHash}`,
					Type: "my_pending",
					Title: "视频审核中",
					Message: `《${v.Title}》正在等待管理员审核`,
					VideoHash: v.VideoHash,
					CoverUrl: coverUrl,
					CreatedOn: v.UploadedOn || v.VideoDate || "",
					Link: "/manage"
				});
			} else if (v.ReviewStatus === "rejected") {
				notifications.push({
					Id: `my-rejected#${v.VideoHash}`,
					Type: "my_rejected",
					Title: "视频未通过审核",
					Message: `《${v.Title}》${v.ReviewNote ? `：${v.ReviewNote}` : "未通过管理员审核"}`,
					VideoHash: v.VideoHash,
					CoverUrl: coverUrl,
					CreatedOn: v.UploadedOn || v.VideoDate || "",
					Link: "/manage"
				});
			}
		}
	}

	notifications.sort((a, b) => (a.CreatedOn < b.CreatedOn ? 1 : -1));

	return {
		notifications,
		unreadCount: notifications.length
	};
};
