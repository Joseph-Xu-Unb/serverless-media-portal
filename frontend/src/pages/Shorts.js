import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import styled from "styled-components";
import SpinnerCentered from "../components/SpinnerCentered";
import { authGet } from "../lib/auth-fetch";
import { getSavedHashFromLocalStorage } from "../lib/local-storage";

const base = process.env.PUBLIC_URL || "";
const isWeChat = () => /micromessenger/i.test(navigator.userAgent);
const imageUrl = name => `https://${process.env.REACT_APP_imageCloudfrontDomain}/${name}`;
const videoUrl = name => `https://${process.env.REACT_APP_videoCloudfrontDomain}/${name}`;

// Signed-in users swipe through everything they may see; visitors only public videos
const loadFeed = async () => {
	if (getSavedHashFromLocalStorage()) {
		const res = await authGet("http://localhost:3001/dev/listAllVideosForUser");
		if (res && res.success) {
			return { videos: res.videos, isSignedIn: true };
		}
	}

	const res = await authGet("http://localhost:3001/dev/listPublicVideos");
	return { videos: (res && res.videos) || [], isSignedIn: false };
};

export default function Shorts() {
	const { videoHash } = useParams();
	const [feed, setFeed] = useState(null);
	const [activeIndex, setActiveIndex] = useState(0);
	const [isMuted, setIsMuted] = useState(true);
	const slides = useRef([]);

	useEffect(() => {
		loadFeed().then(({ videos, isSignedIn }) => {
			const sorted = [...videos].sort((a, b) => (a.VideoDate < b.VideoDate ? 1 : -1));
			const start = sorted.findIndex(x => x.VideoHash === videoHash);
			setActiveIndex(Math.max(start, 0));
			setFeed({ videos: sorted, isSignedIn, start });
		});
	}, []);

	// Jump to the video that was clicked or forwarded
	useLayoutEffect(() => {
		if (feed && feed.start > 0) {
			slides.current[feed.start].scrollIntoView();
		}
	}, [feed]);

	useEffect(() => {
		if (!feed || feed.start < 0) {
			return undefined;
		}

		const observer = new IntersectionObserver(entries => {
			entries.forEach(entry => {
				if (entry.isIntersecting) {
					setActiveIndex(Number(entry.target.dataset.index));
				}
			});
		}, { threshold: 0.6 });

		slides.current.forEach(x => x && observer.observe(x));
		return () => observer.disconnect();
	}, [feed]);

	// Keep the address and title on the current video, so forwarding sends that one
	useEffect(() => {
		const video = feed && feed.start >= 0 && feed.videos[activeIndex];
		if (video) {
			window.history.replaceState(window.history.state, "", `${base}/v/${video.VideoHash}`);
			document.title = video.Title;
		}
	}, [feed, activeIndex]);

	if (!feed) {
		return <SpinnerCentered />;
	}

	if (feed.start < 0) {
		return (
			<Screen>
				<Message>
					<p>This video is private or no longer available.</p>
					<a href={`${base}/`}>{feed.isSignedIn ? "Go to home" : "Log in or sign up"}</a>
				</Message>
			</Screen>
		);
	}

	return (
		<Screen>
			<TopBar>
				<a href={`${base}/`}>{feed.isSignedIn ? "‹ Home" : "Log in / Sign up"}</a>
				<button type="button" onClick={() => setIsMuted(!isMuted)}>
					{isMuted ? "🔇 Tap for sound" : "🔊 Sound on"}
				</button>
			</TopBar>
			<Feed>
				{feed.videos.map((video, index) => (
					<Slide key={video.VideoHash} data-index={index} ref={el => { slides.current[index] = el; }}>
						<Short
							video={video}
							isActive={index === activeIndex}
							isNear={Math.abs(index - activeIndex) <= 1}
							isMuted={isMuted}
							isSignedIn={feed.isSignedIn}
						/>
					</Slide>
				))}
			</Feed>
		</Screen>
	);
}

function Short({ video, isActive, isNear, isMuted, isSignedIn }) {
	const player = useRef(null);
	const [isPaused, setIsPaused] = useState(false);
	const [notice, setNotice] = useState("");
	const hasCountedView = useRef(false);
	const isPublic = Array.isArray(video.Tags) && video.Tags.includes("Public");

	useEffect(() => {
		const el = player.current;
		if (!el) {
			return;
		}

		if (isActive) {
			// Some phones block autoplay; the play button then stays on screen
			const playing = el.play();
			if (playing) {
				playing.catch(() => setIsPaused(true));
			}
		} else {
			el.pause();
			setNotice("");
		}
	}, [isActive, isNear]);

	useEffect(() => {
		if (player.current) {
			player.current.muted = isMuted;
		}
	}, [isMuted, isNear]);

	const onPlay = () => {
		setIsPaused(false);
		if (isSignedIn && !hasCountedView.current) {
			hasCountedView.current = true;
			authGet(`http://localhost:3001/dev/addViewToVideo?videoHash=${video.VideoHash}`);
		}
	};

	const togglePlay = () => {
		const el = player.current;
		if (el.paused) {
			el.play();
		} else {
			el.pause();
		}
	};

	const share = async () => {
		const url = `${window.location.origin}${base}/v/${video.VideoHash}`;

		if (!isPublic) {
			setNotice("Private video: only members with access can open this link.");
		} else if (isWeChat()) {
			setNotice("Tap ··· at the top right to forward this video.");
			return;
		}

		if (navigator.share && !isWeChat()) {
			try {
				await navigator.share({ title: video.Title, url });
				return;
			} catch {
				// Cancelled or unsupported; copy instead
			}
		}

		try {
			await navigator.clipboard.writeText(url);
			if (isPublic) {
				setNotice("Link copied");
			}
		} catch {
			window.prompt("Copy this link:", url);
		}
	};

	return (
		<>
			{isNear ? (
				<video
					ref={player}
					src={videoUrl(video.VideoFileName)}
					poster={imageUrl(video.ThumbnailName)}
					preload="auto"
					loop
					muted
					playsInline
					webkit-playsinline="true"
					x5-playsinline="true"
					x5-video-player-type="h5-page"
					onClick={togglePlay}
					onPlay={onPlay}
					onPause={() => setIsPaused(isActive)}
				/>
			) : (
				<img src={imageUrl(video.ThumbnailName)} alt="" loading="lazy" />
			)}
			{isActive && isPaused && <PlayButton type="button" onClick={togglePlay} aria-label="Play">▶</PlayButton>}
			<Actions>
				<button type="button" onClick={share}>↗<span>Share</span></button>
				{isSignedIn && <a href={`${base}/watch/${video.VideoHash}`}>💬<span>Details</span></a>}
			</Actions>
			<Caption>
				<strong>{video.Title}</strong>
				<p>{video.Description}</p>
				{notice && <em>{notice}</em>}
			</Caption>
		</>
	);
}

const Screen = styled.div`
	position: fixed;
	top: 0;
	left: 0;
	width: 100%;
	height: 100vh;
	height: 100dvh;
	background: #000;
	color: #fff;
	z-index: 2000;

	a, a:hover, button { color: #fff; }
	button { background: none; border: 0; cursor: pointer; }
`;

const Feed = styled.div`
	height: 100%;
	overflow-y: scroll;
	scroll-snap-type: y mandatory;
	overscroll-behavior: contain;
	-webkit-overflow-scrolling: touch;
`;

const Slide = styled.section`
	position: relative;
	height: 100%;
	scroll-snap-align: start;
	scroll-snap-stop: always;

	video, img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
`;

const TopBar = styled.div`
	position: absolute;
	top: 0;
	left: 0;
	right: 0;
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 12px 16px;
	z-index: 1;
	text-shadow: 0 1px 3px #000;
`;

const PlayButton = styled.button`
	position: absolute;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
	font-size: 4rem;
	opacity: 0.8;
`;

const Actions = styled.div`
	position: absolute;
	right: 12px;
	bottom: 110px;
	display: flex;
	flex-direction: column;
	gap: 20px;
	text-align: center;
	font-size: 1.6rem;
	text-shadow: 0 1px 3px #000;

	span { display: block; font-size: 0.75rem; }
`;

const Caption = styled.div`
	position: absolute;
	left: 16px;
	right: 80px;
	bottom: 24px;
	text-shadow: 0 1px 3px #000;
	pointer-events: none;

	p {
		margin: 4px 0 0;
		font-size: 0.9rem;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
`;

const Message = styled.div`
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	height: 100%;
	padding: 0 24px;
	text-align: center;

	a { text-decoration: underline; }
`;
