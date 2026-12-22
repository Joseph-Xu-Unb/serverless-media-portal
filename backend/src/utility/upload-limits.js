// Members' limits. Admins (the site owner) are not limited to these.
module.exports = {
	MEMBER_MAX_BYTES: 50 * 1024 * 1024,
	MEMBER_VIDEOS_PER_DAY: 2,
	// Upload forms a member may request a day, to allow for retries
	MEMBER_FORMS_PER_DAY: 10,
	ADMIN_MAX_BYTES: 512 * 1024 * 1024
};
