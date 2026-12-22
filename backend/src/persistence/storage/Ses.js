const AWS = require("aws-sdk");

module.exports.SendEmail = async (to, subject, text) => {
	await new AWS.SES().sendEmail({
		Source: process.env.senderEmail,
		Destination: { ToAddresses: [to] },
		Message: {
			Subject: { Data: subject, Charset: "UTF-8" },
			Body: { Text: { Data: text, Charset: "UTF-8" } }
		}
	}).promise();
};
