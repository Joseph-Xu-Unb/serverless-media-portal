const authorizeAdmin = require("../use-cases/authorization/authorize-admin");
const authorizeUser = require("../use-cases/authorization/authorize-user");
const { getAuthToken, getSourceIp } = require("../utility/request-helpers");
const { consume, used } = require("../utility/rate-limit");

// Guessing logins is cut off: this many unknown ones from one address in ten minutes
const MAX_FAILURES = 30;
const WINDOW_SECONDS = 10 * 60;

const authorizer = (name, authorize) => async (event, context, callback) => {
	try {
		const ip = getSourceIp(event);

		if (await used("auth-failure", ip, WINDOW_SECONDS) >= MAX_FAILURES) {
			throw new Error("Too many failed logins");
		}

		const res = await authorize(getAuthToken(event));

		if (res.authorized) {
			return getAllowPolicy(event.methodArn, res.userObj);
		}
		if (res.isUnknownLogin) {
			await consume("auth-failure", ip, MAX_FAILURES, WINDOW_SECONDS);
		}
		throw new Error("User not authorized");
	} catch (e) {
		// The request itself is not logged: its headers hold the login
		console.log(`Unauthorized user in ${name}: ${e.message}`);
		callback("Unauthorized", null);
	}
};

module.exports.authorizeUser = authorizer("authorizeUser", authorizeUser);
module.exports.authorizeAdmin = authorizer("authorizeAdmin", authorizeAdmin);

const getAllowPolicy = (methodArn, userObj) => {
	return {
		principalId: "user",
		policyDocument: {
			Version: "2012-10-17",
			Statement: [{
				Action: "execute-api:Invoke",
				Effect: "Allow",
				Resource: methodArn
			}]
		},
		context: {
			"user": JSON.stringify(userObj)
		}
	};
};
