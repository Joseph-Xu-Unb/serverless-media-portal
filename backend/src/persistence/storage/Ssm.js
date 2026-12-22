const AWS = require("aws-sdk");

const cache = new Map();

// Reads a SecureString once per Lambda container
module.exports = async name => {
	if (!cache.has(name)) {
		const res = await new AWS.SSM().getParameter({ Name: name, WithDecryption: true }).promise();
		cache.set(name, res.Parameter.Value);
	}

	return cache.get(name);
};
