import React, { useState, useContext } from "react";
import { authGet } from "../lib/auth-fetch";
import VideoContext from "./VideoContext";
import styles from "./VideoPlayer.module.css";

export function VideoPlayer() {
	const { video } = useContext(VideoContext);
	const [hasViewCountBeenUpdated, setHasViewCountBeenUpdated] = useState(false);

	const addViewCountToVideo = async () => {
		if(!hasViewCountBeenUpdated) {
			await authGet(`http://localhost:3001/dev/addViewToVideo?videoHash=${video.VideoHash}`);
			setHasViewCountBeenUpdated(true);
		}
	};

	return (
		<video
			controls
			playsInline
			preload="metadata"
			poster={
				video.ThumbnailName
					? video.CoverUrl
					: undefined
			}
			className={styles["video-player"]}
			onPlay={addViewCountToVideo}
		>
			<source src={video.VideoUrl} type="video/mp4" />
			Sorry, your browser does not support embedded videos.
		</video>
	);
}
