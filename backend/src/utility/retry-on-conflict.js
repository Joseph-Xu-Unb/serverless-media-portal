// Saving fails if someone else saved the video since it was read. work() must read it again.
module.exports = async (work, attempts = 6) => {
	for (let attempt = 1; ; attempt += 1) {
		try {
			return await work();
		} catch (e) {
			if (e.code !== "ConditionalCheckFailedException" || attempt >= attempts) {
				throw e;
			}
			await new Promise(resolve => setTimeout(resolve, Math.random() * 50 * attempt));
		}
	}
};
