const LimitDao = require("../persistence/daos/LimitDao");

const HOUR = 60 * 60;
const DAY = 24 * HOUR;

const bucket = (name, who, windowSeconds) => {
	const window = Math.floor(Date.now() / 1000 / windowSeconds);

	return { id: `${name}#${who}#${window}`, expiresAt: (window + 2) * windowSeconds };
};

// True if this counts as one more use within the limit
const consume = async (name, who, limit, windowSeconds) => {
	const { id, expiresAt } = bucket(name, who, windowSeconds);

	return LimitDao.Increment(id, limit, expiresAt);
};

const used = async (name, who, windowSeconds) => {
	const record = await LimitDao.Get(bucket(name, who, windowSeconds).id);

	return record ? record.Hits : 0;
};

module.exports = { consume, used, HOUR, DAY };
