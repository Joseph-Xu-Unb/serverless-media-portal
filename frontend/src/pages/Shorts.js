import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import styled, { keyframes } from "styled-components";
import SpinnerCentered from "../components/SpinnerCentered";
import { authGet, authPost } from "../lib/auth-fetch";
import isUserAdmin from "../lib/is-user-admin";
import { CommentSheet, VisibilitySheet } from "../components/ShortsSheets";
import { getSavedHashFromLocalStorage } from "../lib/local-storage";
import loadProfile from "../lib/load-profile";
import useVideoGestures from "../lib/use-video-gestures";

const base = process.env.PUBLIC_URL || "";
const isWeChat = () => /micromessenger/i.test(navigator.userAgent);
// Not every phone reports this; those that don't are treated as fast
const isSlowConnection = () => {
	const connection = navigator.connection;
	return Boolean(connection && (connection.saveData || /2g|3g/.test(connection.effectiveType || "")));
};

// Signed-in users swipe through everything they may see; visitors only public videos.
// Opened from a profile, the feed is that person's videos.
// A video opened from a link that isn't in the list is put at the front.
const loadFeed = async (videoHash, profileId) => {
	let videos = null;
	let isSignedIn = false;

	if (profileId) {
		const data = await loadProfile(profileId);
		if (data) {
			// Ones still converting can't be played yet
			videos = data.videos.filter(x => x.VideoUrl);
			isSignedIn = data.isSignedIn;
		}
	}

	if (videos === null && getSavedHashFromLocalStorage()) {
		const res = await authGet("http://localhost:3001/dev/listAllVideosForUser");
		if (res && res.success) {
			videos = res.videos;
			isSignedIn = true;
		}
	}

	if (videos === null) {
		const res = await authGet("http://localhost:3001/dev/listPublicVideos");
		videos = (res && res.videos) || [];
	}

	if (!profileId) {
		videos = [...videos].sort((a, b) => (a.VideoDate < b.VideoDate ? 1 : -1));
	}

	if (!videos.some(x => x.VideoHash === videoHash)) {
		let res = isSignedIn
			? await authGet(`http://localhost:3001/dev/getVideo?videoHash=${videoHash}`)
			: null;
		if (!res || !res.success || !res.video.VideoUrl) {
			res = await authGet(`http://localhost:3001/dev/getSharedVideo?videoHash=${videoHash}`);
		}
		if (res && res.success) {
			videos = [res.video, ...videos];
		}
	}

	return { videos, isSignedIn, start: videos.findIndex(x => x.VideoHash === videoHash) };
};

export default function Shorts() {
	const { videoHash } = useParams();
	const [searchParams] = useSearchParams();
	const [feed, setFeed] = useState(null);
	const [activeIndex, setActiveIndex] = useState(0);
	const [isMuted, setIsMuted] = useState(true);
	const slides = useRef([]);
	const [isAdmin, setIsAdmin] = useState(false);
	const [sheet, setSheet] = useState(null);

	const updateVideo = (hash, changes) => setFeed(current => ({
		...current,
		videos: current.videos.map(x => (x.VideoHash === hash ? { ...x, ...changes } : x))
	}));

	useEffect(() => {
		loadFeed(videoHash, searchParams.get("user")).then(async result => {
			setActiveIndex(Math.max(result.start, 0));
			setFeed(result);
			if (result.isSignedIn) {
				setIsAdmin(await isUserAdmin());
			}
		});
	}, []);

	// Jump to the video that was clicked or forwarded
	useLayoutEffect(() => {
		if (feed && feed.start > 0) {
			slides.current[feed.start].scrollIntoView();
		}
	}, [Boolean(feed)]);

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
	}, [Boolean(feed)]);

	// Keep the address and title on the current video, so forwarding sends that one
	useEffect(() => {
		const video = feed && feed.start >= 0 && feed.videos[activeIndex];
		if (video) {
			window.history.replaceState(window.history.state, "", `${base}/v/${video.VideoHash}${window.location.search}`);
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
				{feed.isSignedIn && <a href={`${base}/post`} aria-label="Post a video">＋ Post</a>}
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
							isNext={index === activeIndex + 1}
							isMuted={isMuted}
							isSignedIn={feed.isSignedIn}
							isAdmin={isAdmin}
							updateVideo={updateVideo}
							openSheet={type => setSheet({ type, hash: video.VideoHash })}
						/>
					</Slide>
				))}
			</Feed>
			{sheet && sheet.type === "comments" && (
				<CommentSheet
					videoHash={sheet.hash}
					isAdmin={isAdmin}
					onCount={count => updateVideo(sheet.hash, { CommentCount: count })}
					onClose={() => setSheet(null)}
				/>
			)}
			{sheet && sheet.type === "visibility" && (
				<VisibilitySheet
					video={feed.videos.find(x => x.VideoHash === sheet.hash)}
					onChanged={(Visibility, PendingApproval) => updateVideo(sheet.hash, { Visibility, PendingApproval })}
					onClose={() => setSheet(null)}
				/>
			)}
		</Screen>
	);
}

function Short({ video, isActive, isNear, isNext, isMuted, isSignedIn, isAdmin, updateVideo, openSheet }) {
	const player = useRef(null);
	const [isPaused, setIsPaused] = useState(false);
	const [notice, setNotice] = useState("");
	const hasCountedView = useRef(false);
	const [time, setTime] = useState(0);
	const [duration, setDuration] = useState(video.Duration || 0);
	const [burst, setBurst] = useState(0);
	const canShare = video.Visibility === "public" && !video.PendingApproval;
	const canInteract = isSignedIn;
	const channel = video.OwnerName || "My Vlog";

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
			el.playbackRate = 1;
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
		if (canInteract && !hasCountedView.current) {
			hasCountedView.current = true;
			authGet(`http://localhost:3001/dev/addViewToVideo?videoHash=${video.VideoHash}`);
		}
	};

	const togglePlay = () => {
		const el = player.current;
		if (el.paused) {
			const playing = el.play();
			if (playing) {
				playing.catch(() => setIsPaused(true));
			}
		} else {
			el.pause();
		}
	};

	const needAccount = () => setNotice("Log in or sign up (top left) to like and comment.");

	const like = async () => {
		if (!canInteract) {
			needAccount();
			return;
		}

		const before = { HasLiked: video.HasLiked, LikeCount: video.LikeCount || 0 };
		const liked = !before.HasLiked;
		updateVideo(video.VideoHash, { HasLiked: liked, LikeCount: before.LikeCount + (liked ? 1 : -1) });

		const res = await authPost("http://localhost:3001/dev/toggleLike", { VideoHash: video.VideoHash, Liked: liked });
		updateVideo(video.VideoHash, res && res.success ? { HasLiked: res.HasLiked, LikeCount: res.LikeCount } : before);
	};

	const report = async () => {
		const reason = window.prompt("What is wrong with this video?");
		if (reason === null) {
			return;
		}
		const res = await authPost("http://localhost:3001/dev/reportVideo", { VideoHash: video.VideoHash, Reason: reason });
		setNotice(res && res.success ? "Thanks. The site owner will take a look." : "Couldn't send your report.");
	};

	// Double-tap only ever likes; the heart button is how to take it back
	const doubleTapLike = () => {
		setBurst(x => x + 1);
		if (!video.HasLiked) {
			like();
		}
	};

	const gestures = useVideoGestures({ player, togglePlay, onDoubleTap: doubleTapLike });

	const seek = e => {
		const value = Number(e.target.value);
		setTime(value);
		if (player.current) {
			player.current.currentTime = value;
		}
	};

	// The first video plays; the next one is fetched ahead, only its start on a slow connection
	const preload = isActive || (isNext && !isSlowConnection()) ? "auto" : "metadata";

	const share = async () => {
		const url = `${window.location.origin}${base}/v/${video.VideoHash}`;

		if (!canShare) {
			if (video.PendingApproval) {
				setNotice("You can forward this once it has been approved.");
			} else {
				setNotice(video.CanManage
					? "This video is private. Make it public first."
					: "This video is private and can't be forwarded.");
			}
			return;
		}

		if (isWeChat()) {
			setNotice("Tap ··· at the top right to forward this video.");
			return;
		}

		if (navigator.share) {
			try {
				await navigator.share({ title: video.Title, url });
				return;
			} catch {
				// Cancelled or unsupported; copy instead
			}
		}

		try {
			await navigator.clipboard.writeText(url);
			setNotice("Link copied");
		} catch {
			window.prompt("Copy this link:", url);
		}
	};

	return (
		<>
			{isNear ? (
				<video
					ref={player}
					src={video.VideoUrl}
					poster={video.CoverUrl}
					preload={preload}
					loop
					muted
					playsInline
					webkit-playsinline="true"
					x5-playsinline="true"
					x5-video-player-type="h5-page"
					{...gestures.handlers}
					onLoadedMetadata={e => setDuration(e.target.duration)}
					onTimeUpdate={e => setTime(e.target.currentTime)}
					onError={() => setNotice("This video didn't load. Reload the page to try again.")}
					onPlay={onPlay}
					onPause={() => setIsPaused(isActive)}
				/>
			) : (
				<img src={video.CoverUrl} alt="" loading="lazy" />
			)}
			{gestures.isFast && <Speed>2× speed</Speed>}
			{burst > 0 && <Burst key={burst} aria-hidden="true">♥</Burst>}
			{isActive && duration > 0 && (
				<Progress type="range" min="0" max={duration} step="0.1" value={Math.min(time, duration)}
					onChange={seek} aria-label="Position in video" />
			)}
			{isActive && isPaused && <PlayButton type="button" onClick={togglePlay} aria-label="Play">▶</PlayButton>}
			<Actions>
				<Avatar as={video.OwnerId ? "a" : "div"} title={channel}
					href={video.OwnerId ? `${base}/u/${video.OwnerId}` : undefined} aria-label={`${channel}'s profile`}>
					{video.OwnerPhotoUrl ? <img src={video.OwnerPhotoUrl} alt="" /> : channel.charAt(0).toUpperCase()}
				</Avatar>
				<button type="button" onClick={like} aria-pressed={Boolean(video.HasLiked)} aria-label="Like">
					<Heart liked={video.HasLiked}>♥</Heart><span>{video.LikeCount || 0}</span>
				</button>
				<button type="button" onClick={() => (canInteract ? openSheet("comments") : needAccount())} aria-label="Comments">
					💬<span>{video.CommentCount || 0}</span>
				</button>
				<button type="button" onClick={share}>↗<span>Share</span></button>
				{video.CanManage && (
					<button type="button" onClick={() => openSheet("visibility")}>
						{video.Visibility === "public" ? "🌍" : "🔒"}
						<span>{video.Visibility}</span>
					</button>
				)}
				{canInteract && !video.IsMine && <button type="button" onClick={report}>⚑<span>Report</span></button>}
				{canInteract && <a href={`${base}/watch/${video.VideoHash}`}>ⓘ<span>Details</span></a>}
			</Actions>
			<Caption>
				<strong>@{channel}</strong>
				{!(video.Description || "").startsWith(video.Title) && <div>{video.Title}</div>}
				{video.PendingApproval && <em>Waiting for approval before it is public</em>}
				{video.Hidden && <em>Hidden by the site owner</em>}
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

	> video, > img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	/* Holding a finger down plays faster instead of opening the phone's menu */
	> video {
		-webkit-touch-callout: none;
		-webkit-user-select: none;
		user-select: none;
	}
`;

const Speed = styled.div`
	position: absolute;
	top: 56px;
	left: 50%;
	transform: translateX(-50%);
	padding: 4px 12px;
	border-radius: 999px;
	background: rgba(0, 0, 0, 0.6);
	pointer-events: none;
`;

const pop = keyframes`
	0% { opacity: 0; transform: translate(-50%, -50%) scale(0.4); }
	20% { opacity: 1; transform: translate(-50%, -50%) scale(1.2); }
	80% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
	100% { opacity: 0; transform: translate(-50%, -70%) scale(1); }
`;

const Burst = styled.div`
	position: absolute;
	top: 45%;
	left: 50%;
	font-size: 7rem;
	color: #fe2c55;
	pointer-events: none;
	opacity: 0;
	animation: ${pop} 0.8s ease-out;
`;

const Progress = styled.input`
	position: absolute;
	left: 8px;
	right: 8px;
	bottom: 2px;
	width: calc(100% - 16px);
	height: 20px;
	z-index: 1;
	accent-color: #fff;
	/* Dragging it must not scroll the feed */
	touch-action: none;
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
	max-height: calc(100% - 160px);
	display: flex;
	flex-direction: column;
	gap: 20px;
	text-align: center;
	font-size: 1.6rem;
	text-shadow: 0 1px 3px #000;

	span { display: block; font-size: 0.75rem; }
`;

const Avatar = styled.div`
	width: 46px;
	height: 46px;
	border-radius: 50%;
	border: 2px solid #fff;
	background: linear-gradient(135deg, #7b2ff7, #f0567a);
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 1.2rem;
	font-weight: 700;
	overflow: hidden;

	img { width: 100%; height: 100%; object-fit: cover; }
`;

const Heart = styled.i`
	font-style: normal;
	font-size: 2.1rem;
	line-height: 1;
	color: ${props => (props.liked ? "#fe2c55" : "#fff")};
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
