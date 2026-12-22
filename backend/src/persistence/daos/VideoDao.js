const Dynamo = require("../storage/DynamoDb");
const { marshall } = require("../../utility/marshalling");

const PRIMARY_KEY = "VideoHash";

module.exports = class VideoDao {
	static async GetVideo(videoHash) {
		return new Dynamo().GetRecordFromTable(
			process.env.videoTableName,
			PRIMARY_KEY,
			videoHash
		);
	}

	static async ListAllVideos() {
		return new Dynamo().GetAllRowsFromTable(
			process.env.videoTableName
		);
	}

	static async GetVideosVisibleWithTags(tagList) {
		//
	}

	static async DeleteVideo(videoHash) {
		return new Dynamo().DeleteRowFromTable(
			process.env.videoTableName,
			PRIMARY_KEY,
			videoHash
		);
	}

	// Refuses to overwrite a copy saved since this one was read, so that a view or a like
	// arriving at the same moment can't undo a hide, block or approval
	static async AddVideo(videoModel) {
		const expected = videoModel.Version;
		const version = (expected || 0) + 1;

		await new Dynamo().GetSdk().putItem({
			TableName: process.env.videoTableName,
			Item: marshall({ ...videoModel, Version: version }),
			...(expected
				? {
					ConditionExpression: "Version = :expected",
					ExpressionAttributeValues: marshall({ ":expected": expected })
				}
				: { ConditionExpression: "attribute_not_exists(Version)" })
		}).promise();

		videoModel.Version = version;
	}
};
