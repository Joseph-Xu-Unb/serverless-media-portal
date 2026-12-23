const VideoDao = require("../../persistence/daos/VideoDao");
const loadOwners = require("../../utility/owners");
const { toVideoView } = require("../../utility/public-views");
const { isListed } = require("../../utility/access");

module.exports = async (user, media) => {
	const subscribedIds = Array.isArray(user.Subscriptions) ? user.Subscriptions : [];
	const owners = await loadOwners();
	const subscribedSet = new Set(subscribedIds);

	const channels = subscribedIds
		.map(id => owners.get(id))
		.filter(owner => owner && !owner.Blocked)
		.map(owner => ({
			UserId: owner.UserId,
			DisplayName: owner.DisplayName,
			PhotoUrl: owner.PhotoName ? media.imageUrl(owner.PhotoName) : undefined
		}));

	const videos = subscribedIds.length === 0
		? []
		: (await VideoDao.ListAllVideos())
			.filter(x => subscribedSet.has(x.OwnerId) && isListed(x, user))
			.sort((a, b) => (a.VideoDate < b.VideoDate ? 1 : -1))
			.map(x => toVideoView(x, user, media, owners));

	return { channels, videos };
};
