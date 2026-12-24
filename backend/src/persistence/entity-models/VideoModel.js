const getRandomString = require("../../utility/get-random-string");

// Every save rebuilds the record from this model, so a field not listed here is lost
const OPTIONAL_FIELDS = [
	"Visibility", "Status", "SourceKey", "OriginalFileName", "ConvertRequestedOn",
	"OwnerId", "Hidden", "OwnerBlocked", "Reports", "Version", "ReviewStatus", "ReviewNote"
];

module.exports = class VideoModel {
	constructor(data) {
		if (!data) {
			throw new Error("No video data provided");
		}

		if (typeof data.Title !== "string" || data.Title.length <= 0 || data.Title.length > 200) {
			throw new Error("A valid title with max 200 chars must be provided");
		}

		if (!data.ViewCount) {
			this.ViewCount = 0;
		} else if (!Number.isInteger(Number(data.ViewCount)) || Number(data.ViewCount) < 0) {
			throw new Error("View count must be an integer >= 0");
		} else {
			this.ViewCount = data.ViewCount;
		}

		if (!data.VideoHash) {
			this.VideoHash = getRandomString(11);
		} else if (typeof data.VideoHash !== "string" || data.VideoHash.length < 8 || data.VideoHash.length > 32) {
			throw new Error("VideoHash must be between 8 and 32 characters");
		} else {
			this.VideoHash = data.VideoHash;
		}

		if (!data.UploadedOn) {
			this.UploadedOn = new Date().toISOString();
		} else if (Number.isNaN(Date.parse(data.UploadedOn))) {
			throw new Error("UploadedOn must be a valid date");
		} else {
			this.UploadedOn = data.UploadedOn;
		}

		// Date.parse alone accepts almost any text with a year in it
		if (!/^\d{4}-\d{2}-\d{2}(T[\d:.]+Z?)?$/.test(data.VideoDate) || Number.isNaN(Date.parse(data.VideoDate))) {
			throw new Error("Valid video date must be supplied");
		}

		if (data.Description && typeof data.Description !== "string") {
			throw new Error("Description must be text");
		}

		if (data.Description && data.Description.length > 5000) {
			throw new Error("Optional description cannot exceed 5000 chars");
		}

		// Not known until a video has been converted
		if (!data.Duration && data.Status !== "processing" && data.Status !== "failed") {
			throw new Error("VideoModel must have a duration");
		}

		if (!data.Tags || !Array.isArray(data.Tags) || data.Tags.Length === 0) {
			throw new Error("VideoModel requires one or more tags to be set");
		}

		if (!data.VideoFileName) {
			throw new Error("VideoModel requires a VideoFileName");
		}

		if (!data.ThumbnailName) {
			throw new Error("VideoModel requires a ThumbnailName");
		}

		this.Description = data.Description || "";
		this.VideoDate = data.VideoDate;
		this.Title = data.Title;
		this.Duration = data.Duration || 0;
		this.Tags = data.Tags;
		this.VideoFileName = data.VideoFileName;
		this.ThumbnailName = data.ThumbnailName;
		this.Comments = data.Comments;
		// Every save rebuilds the record, so these must be copied or they are lost
		this.Likes = data.Likes || [];
		for (const field of OPTIONAL_FIELDS) {
			if (data[field] !== undefined) {
				this[field] = data[field];
			}
		}
	}
};
