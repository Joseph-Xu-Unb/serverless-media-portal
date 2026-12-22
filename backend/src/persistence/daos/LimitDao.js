const AWS = require("aws-sdk");
const { marshall, unmarshall } = require("../../utility/marshalling");

// Short-lived records: counters for limits, and email verification tokens.
// DynamoDB removes them some time after ExpiresAt.
const table = () => process.env.limitTableName;

module.exports = class LimitDao {
	// Adds one, unless the counter has already reached the limit
	static async Increment(id, limit, expiresAt) {
		try {
			await new AWS.DynamoDB().updateItem({
				TableName: table(),
				Key: marshall({ Id: id }),
				UpdateExpression: "ADD Hits :one SET ExpiresAt = :expires",
				ConditionExpression: "attribute_not_exists(Hits) OR Hits < :limit",
				ExpressionAttributeValues: marshall({ ":one": 1, ":limit": limit, ":expires": expiresAt })
			}).promise();

			return true;
		} catch (e) {
			if (e.code === "ConditionalCheckFailedException") {
				return false;
			}
			throw e;
		}
	}

	static async Get(id) {
		const res = await new AWS.DynamoDB().getItem({ TableName: table(), Key: marshall({ Id: id }) }).promise();

		return res && res.Item ? unmarshall(res.Item) : undefined;
	}

	static async Put(item) {
		await new AWS.DynamoDB().putItem({ TableName: table(), Item: marshall(item) }).promise();
	}

	static async Delete(id) {
		await new AWS.DynamoDB().deleteItem({ TableName: table(), Key: marshall({ Id: id }) }).promise();
	}
};
