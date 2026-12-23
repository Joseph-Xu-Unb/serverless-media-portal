const UserDao = require("../../persistence/daos/UserDao");
const VideoDao = require("../../persistence/daos/VideoDao");
const loadOwners = require("../../utility/owners");
const getRandomString = require("../../utility/get-random-string");
const { canView } = require("../../utility/access");
const { toVideoView } = require("../../utility/public-views");

const MAX_PLAYLISTS = 50;
const MAX_NAME_LENGTH = 60;

const normalizeName = name => String(name || "").trim();

module.exports.list = async (user, media) => {
	const record = await UserDao.GetUser(user.UserHash);
	const raw = (record && Array.isArray(record.Playlists)) ? record.Playlists : [];
	const allVideos = await VideoDao.ListAllVideos();
	const owners = await loadOwners();
	const videoMap = new Map(allVideos.map(v => [v.VideoHash, v]));

	const playlists = raw.map(pl => {
		const videos = (pl.VideoHashes || [])
			.map(hash => videoMap.get(hash))
			.filter(v => v && canView(v, user))
			.map(v => toVideoView(v, user, media, owners));

		return {
			PlaylistId: pl.PlaylistId,
			Name: pl.Name,
			CreatedOn: pl.CreatedOn,
			VideoHashes: videos.map(v => v.VideoHash),
			VideoCount: videos.length,
			CoverUrl: videos[0] ? videos[0].CoverUrl : undefined,
			Videos: videos
		};
	});

	return { playlists };
};

module.exports.create = async (name, initialVideoHash, user) => {
	const cleanName = normalizeName(name);
	if (!cleanName || cleanName.length > MAX_NAME_LENGTH) {
		throw new Error(`Playlist name must be 1 to ${MAX_NAME_LENGTH} characters`);
	}

	const record = await UserDao.GetUser(user.UserHash);
	if (!record) {
		throw new Error("No such user");
	}

	const current = Array.isArray(record.Playlists) ? record.Playlists : [];
	if (current.length >= MAX_PLAYLISTS) {
		throw new Error(`You can create up to ${MAX_PLAYLISTS} playlists`);
	}

	const VideoHashes = [];
	if (initialVideoHash) {
		const video = await VideoDao.GetVideo(initialVideoHash);
		if (video && canView(video, user)) {
			VideoHashes.push(video.VideoHash);
		}
	}

	const playlist = {
		PlaylistId: getRandomString(10),
		Name: cleanName,
		CreatedOn: new Date().toISOString(),
		VideoHashes
	};

	const Playlists = [playlist, ...current];
	await UserDao.AddUser({ ...record, Playlists });

	return { playlist, Playlists };
};

module.exports.remove = async (playlistId, user) => {
	if (!playlistId) {
		throw new Error("PlaylistId is required");
	}

	const record = await UserDao.GetUser(user.UserHash);
	if (!record) {
		throw new Error("No such user");
	}

	const current = Array.isArray(record.Playlists) ? record.Playlists : [];
	const Playlists = current.filter(x => x.PlaylistId !== playlistId);
	await UserDao.AddUser({ ...record, Playlists });

	return { Playlists };
};

module.exports.toggleVideo = async (playlistId, videoHash, included, user) => {
	if (!playlistId || !videoHash) {
		throw new Error("PlaylistId and VideoHash are required");
	}

	const record = await UserDao.GetUser(user.UserHash);
	if (!record) {
		throw new Error("No such user");
	}

	const current = Array.isArray(record.Playlists) ? record.Playlists : [];
	const target = current.find(x => x.PlaylistId === playlistId);
	if (!target) {
		throw new Error("No such playlist");
	}

	const video = await VideoDao.GetVideo(videoHash);
	if (!video || !canView(video, user)) {
		throw new Error("Video not found or not accessible");
	}

	const existing = Array.isArray(target.VideoHashes) ? target.VideoHashes : [];
	const has = existing.includes(videoHash);
	const nextIncluded = typeof included === "boolean" ? included : !has;
	const nextHashes = nextIncluded
		? (has ? existing : [videoHash, ...existing])
		: existing.filter(x => x !== videoHash);

	const updatedPlaylist = { ...target, VideoHashes: nextHashes };
	const Playlists = current.map(x => (x.PlaylistId === playlistId ? updatedPlaylist : x));

	await UserDao.AddUser({ ...record, Playlists });

	return { Included: nextIncluded, playlist: updatedPlaylist };
};
