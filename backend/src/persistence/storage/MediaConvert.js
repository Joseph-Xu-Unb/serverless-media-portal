const AWS = require("aws-sdk");

// 720p H.264/AAC MP4 with the index at the front, so phones start playing before it has all arrived
const jobSettings = (input, destination) => ({
	TimecodeConfig: { Source: "ZEROBASED" },
	Inputs: [{
		FileInput: input,
		TimecodeSource: "ZEROBASED",
		VideoSelector: { Rotate: "AUTO" },
		AudioSelectors: { "Audio Selector 1": { DefaultSelection: "DEFAULT" } }
	}],
	OutputGroups: [{
		Name: "File Group",
		OutputGroupSettings: {
			Type: "FILE_GROUP_SETTINGS",
			FileGroupSettings: { Destination: destination }
		},
		Outputs: [{
			ContainerSettings: {
				Container: "MP4",
				Mp4Settings: { MoovPlacement: "PROGRESSIVE_DOWNLOAD" }
			},
			VideoDescription: {
				// Fits inside 1280x1280: 720x1280 for upright video, 1280x720 for wide
				Width: 1280,
				Height: 1280,
				ScalingBehavior: "FIT_NO_UPSCALE",
				CodecSettings: {
					Codec: "H_264",
					H264Settings: {
						RateControlMode: "QVBR",
						MaxBitrate: 3000000,
						SceneChangeDetect: "TRANSITION_DETECTION"
					}
				}
			},
			AudioDescriptions: [{
				AudioSourceName: "Audio Selector 1",
				CodecSettings: {
					Codec: "AAC",
					AacSettings: { Bitrate: 96000, CodingMode: "CODING_MODE_2_0", SampleRate: 48000 }
				}
			}]
		}]
	}]
});

module.exports.CreateJob = async ({ input, destination, metadata }) => {
	await new AWS.MediaConvert().createJob({
		Role: process.env.mediaConvertRoleArn,
		Settings: jobSettings(input, destination),
		UserMetadata: { ...metadata, app: process.env.mediaConvertTag }
	}).promise();
};
