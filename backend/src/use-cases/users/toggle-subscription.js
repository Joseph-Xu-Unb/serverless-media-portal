const UserDao = require("../../persistence/daos/UserDao");
const loadOwners = require("../../utility/owners");

module.exports = async (targetUserId, subscribed, user) => {
	if (!targetUserId || typeof targetUserId !== "string") {
		throw new Error("A channel is required");
	}
	if (user.UserId && targetUserId === user.UserId) {
		throw new Error("You cannot subscribe to yourself");
	}

	const owners = await loadOwners();
	const target = owners.get(targetUserId);
	if (!target || target.Blocked) {
		throw new Error("No such channel");
	}

	const record = await UserDao.GetUser(user.UserHash);
	if (!record) {
		throw new Error("No such user");
	}

	const current = Array.isArray(record.Subscriptions) ? record.Subscriptions : [];
	const has = current.includes(targetUserId);
	const nextState = typeof subscribed === "boolean" ? subscribed : !has;
	const Subscriptions = nextState
		? (has ? current : [...current, targetUserId])
		: current.filter(x => x !== targetUserId);

	await UserDao.AddUser({ ...record, Subscriptions });

	return { Subscribed: nextState, Subscriptions };
};
