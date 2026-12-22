const fake = require("./fake-aws");

const HASH_PREFIX = "$2a$10$yGsdhh0HUIWMoECia9IcLe";
const hash = letter => HASH_PREFIX + letter.repeat(31);
const body = res => JSON.parse(res.body);

// An API Gateway event. user is what the authorizer would have attached.
const event = ({ user, data, query, ip = "10.0.0.1" } = {}) => ({
	requestContext: {
		identity: { sourceIp: ip },
		...(user && { authorizer: { user: JSON.stringify(user) } })
	},
	body: JSON.stringify(data || {}),
	queryStringParameters: query
});

const addUser = user => {
	fake.table("users").set(user.UserHash, user);
	return user;
};

const addVideo = video => {
	const full = {
		Title: "A video",
		VideoDate: "2026-01-01",
		Duration: 5,
		Tags: [],
		Comments: [],
		Likes: [],
		VideoFileName: `${video.VideoHash}.mp4`,
		ThumbnailName: `${video.VideoHash}-0.jpg`,
		...video
	};
	fake.table("videos").set(full.VideoHash, full);
	return full;
};

module.exports = { fake, hash, body, event, addUser, addVideo };
