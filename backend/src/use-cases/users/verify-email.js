const UserDao = require("../../persistence/daos/UserDao");
const LimitDao = require("../../persistence/daos/LimitDao");
const Ses = require("../../persistence/storage/Ses");
const getRandomString = require("../../utility/get-random-string");
const { consume, HOUR, DAY } = require("../../utility/rate-limit");

module.exports.send = async user => {
	if (!user.Email || !user.UserId) {
		throw new Error("This account has no email address. Ask the site owner to verify you.");
	}
	if (!process.env.senderEmail) {
		throw new Error("Email isn't set up on this site yet. Ask the site owner to verify you.");
	}
	if (!await consume("verify-email", user.UserId, 3, HOUR)) {
		throw new Error("Please wait a while before asking for another email");
	}

	const token = getRandomString(40);
	await LimitDao.Put({ Id: `verify#${token}`, UserId: user.UserId, ExpiresAt: Math.floor(Date.now() / 1000) + DAY });

	await Ses.SendEmail(
		user.Email,
		"Confirm your email address",
		`Hello ${user.DisplayName},\n\nOpen this link to confirm your email address. It works for one day.\n\n${process.env.frontendUrl}/verify?token=${token}\n\nIf you didn't sign up, you can ignore this email.`
	);
};

module.exports.confirm = async token => {
	const record = token && await LimitDao.Get(`verify#${token}`);

	if (!record || record.ExpiresAt < Date.now() / 1000) {
		throw new Error("This link has expired. Please ask for a new one.");
	}

	const user = (await UserDao.ListUsers()).find(x => x.UserId === record.UserId);

	if (!user) {
		throw new Error("No such user");
	}

	await UserDao.AddUser({ ...user, EmailVerified: true });
	await LimitDao.Delete(`verify#${token}`);
};
