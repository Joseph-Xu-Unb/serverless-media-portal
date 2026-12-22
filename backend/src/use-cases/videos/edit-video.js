const retryOnConflict = require("../../utility/retry-on-conflict");
const addVideo = require("../../application/videos/add-video");
const getManageableVideo = require("../../application/videos/get-manageable-video");
const VideoModel = require("../../persistence/entity-models/VideoModel");
const { isAdmin } = require("../../utility/access");

module.exports = async (formData, user) => retryOnConflict(async () => {
		const existing = await getManageableVideo(formData.VideoHash, user);
		const changes = {
			Title: formData.Title,
			VideoDate: formData.VideoDate,
			Description: formData.Description
		};

		if (isAdmin(user)) {
			changes.ViewCount = formData.ViewCount;
			changes.Tags = formData.Tags;
		} else if (changes.Title !== existing.Title || (changes.Description || "") !== (existing.Description || "")) {
			// New words haven't been approved yet
			changes.NeedsApproval = true;
		}

		await addVideo(new VideoModel({ ...existing, ...changes }));
});
