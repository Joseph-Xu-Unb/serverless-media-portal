// An in-memory stand-in for the parts of aws-sdk the back end uses, so tests need no AWS account
const Module = require("module");
const crypto = require("crypto");

const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", {
	modulusLength: 2048,
	privateKeyEncoding: { type: "pkcs8", format: "pem" },
	publicKeyEncoding: { type: "spki", format: "pem" }
});

Object.assign(process.env, {
	userTableName: "users",
	videoTableName: "videos",
	tagTableName: "tags",
	videoBucketName: "video-bucket",
	imageBucketName: "image-bucket",
	videoCloudfrontDomain: "v.example.net",
	imageCloudfrontDomain: "i.example.net",
	cloudfrontKeyPairId: "KTEST",
	cloudfrontPrivateKeyParameter: "/test/key",
	frontendUrl: "https://app.example.net",
	uploadBucketName: "upload-bucket",
	mediaConvertRoleArn: "arn:aws:iam::1:role/convert",
	mediaConvertTag: "test-stage",
	limitTableName: "limits",
	senderEmail: "site@example.net"
});

const KEYS = { users: "UserHash", videos: "VideoHash", tags: "TagName", limits: "Id" };
const state = { tables: {}, objects: {}, calls: [] };
const copy = x => (x === undefined ? x : JSON.parse(JSON.stringify(x)));
const table = name => (state.tables[name] = state.tables[name] || new Map());
const done = value => ({ promise: async () => (typeof value === "function" ? value() : value) });
const fail = code => Object.assign(new Error(code), { code });

class DynamoDB {
	getItem({ TableName, Key }) {
		return done(() => ({ Item: copy(table(TableName).get(Key[KEYS[TableName]])) }));
	}

	putItem({ TableName, Item, ConditionExpression, ExpressionAttributeValues: values }) {
		return done(() => {
			const key = Item[KEYS[TableName]];
			const current = table(TableName).get(key);
			const conditions = {
				"attribute_not_exists(UserHash)": () => !current,
				"attribute_not_exists(Version)": () => !current || current.Version === undefined,
				"Version = :expected": () => Boolean(current) && current.Version === values[":expected"]
			};
			if (ConditionExpression && !conditions[ConditionExpression]()) {
				throw fail("ConditionalCheckFailedException");
			}
			table(TableName).set(key, copy(Item));
			return {};
		});
	}

	deleteItem({ TableName, Key }) {
		return done(() => {
			table(TableName).delete(Key[KEYS[TableName]]);
			return {};
		});
	}

	// Only the counter update LimitDao makes
	updateItem({ TableName, Key, ExpressionAttributeValues: values }) {
		return done(() => {
			const id = Key[KEYS[TableName]];
			const item = table(TableName).get(id) || { Id: id };
			if (item.Hits >= values[":limit"]) {
				throw fail("ConditionalCheckFailedException");
			}
			table(TableName).set(id, { ...item, Hits: (item.Hits || 0) + 1, ExpiresAt: values[":expires"] });
			return {};
		});
	}

	scan({ TableName }) {
		return done(() => {
			const Items = copy([...table(TableName).values()]);
			return { Items, Count: Items.length };
		});
	}
}
DynamoDB.Converter = { marshall: copy, unmarshall: copy };

class S3 {
	headObject({ Bucket, Key }) {
		return done(() => {
			const object = state.objects[`${Bucket}/${Key}`];
			if (!object) {
				throw fail("NotFound");
			}
			return { ContentLength: object.size };
		});
	}

	getObject({ Bucket, Key }) {
		return done(() => ({ Body: state.objects[`${Bucket}/${Key}`].body }));
	}

	putObject(params) {
		return done(() => {
			state.calls.push(["putObject", params]);
			state.objects[`${params.Bucket}/${params.Key}`] = { size: 1 };
			return {};
		});
	}

	deleteObject({ Bucket, Key }) {
		return done(() => {
			delete state.objects[`${Bucket}/${Key}`];
			return {};
		});
	}

	createPresignedPost(params, callback) {
		state.calls.push(["createPresignedPost", params]);
		callback(null, { url: `https://${params.Bucket}.s3.example.net`, fields: { ...params.Fields } });
	}
}

class MediaConvert {
	createJob(params) {
		return done(() => {
			state.calls.push(["createJob", params]);
			return {};
		});
	}
}

class SSM {
	getParameter() {
		return done({ Parameter: { Value: privateKey } });
	}
}

class SES {
	sendEmail(params) {
		return done(() => {
			state.calls.push(["sendEmail", params]);
			return {};
		});
	}
}

const sdk = { DynamoDB, S3, SSM, MediaConvert, SES };
const load = Module._load;
Module._load = function (request, ...rest) {
	return request === "aws-sdk" ? sdk : load.call(this, request, ...rest);
};

const reset = () => {
	state.tables = {};
	state.objects = {};
	state.calls = [];
};

// Keep handler error logging out of the test output
console.log = () => {};

module.exports = { sdk, state, table, reset, publicKey, privateKey };
