const createAdminTag = require("../../application/misc/create-admin-tag");
const createDefaultAdminUser = require("../../application/misc/create-default-admin-user");
const doAnyUsersExist = require("../../application/misc/do-any-users-exist");
const doesAdminTagExist = require("../../application/misc/does-admin-tag-exist");
const addTag = require("../../application/tags/add-tag");
const assignOwners = require("./assign-owners");
const { SELF_REGISTERED_TAGS } = require("../../utility/public-views");

module.exports = async () => {
	if (!await doAnyUsersExist()) {
		await createDefaultAdminUser();
	}

	if (!await doesAdminTagExist()) {
		await createAdminTag();
	}

	for (const tag of SELF_REGISTERED_TAGS) {
		await addTag(tag);
	}

	await assignOwners();
};
