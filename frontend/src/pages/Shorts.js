import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import styled, { keyframes } from "styled-components";
import SpinnerCentered from "../components/SpinnerCentered";
import { authGet, authPost } from "../lib/auth-fetch";
import isUserAdmin from "../lib/is-user-admin";
import { CommentSheet, VisibilitySheet } from "../components/ShortsSheets";
import PlaylistSheet from "../components/PlaylistSheet";
import WeChatShareOverlay from "../components/WeChatShareOverlay";
import { getSavedHashFromLocalStorage } from "../lib/local-storage";
import loadProfile from "../lib/load-profile";
import useVideoGestures from "../lib/use-video-gestures";
import { getShareUrl, isWeChatBrowser, syncWeChatMeta } from "../lib/share-video";
import {
	BackArrowIcon,
	CommentIcon,
	HeartIcon,
	KebabIcon,
	SearchIcon,
	ShareIcon
} from "../components/YouTubeIcons";

const base = process.env.PUBLIC_URL || "";
const isSlowConnection = () => {
	const connection = navigator.connection;
	return Boolean(connection && (connection.saveData || /2g|3g/.test(connection.effectiveType || "")));
};

const loadFeed = async (videoHash, profileId) => {
	let videos = null;
	let isSignedIn = false;

	if (profileId) {
		const data = await loadProfile(profileId);
		if (data) {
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

	if (videoHash && !videos.some(x => x.VideoHash === videoHash)) {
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

	const start = videoHash
		? videos.findIndex(x => x.VideoHash === videoHash)
		: (videos.length > 0 ? 0 : -1);

	return { videos, isSignedIn, start };
};

export default function Shorts() {
	const { videoHash } = useParams();
	const [searchParams] = useSearchParams();
	const navigate = useNavigate();
	const [feed, setFeed] = useState(null);
	const [activeIndex, setActiveIndex] = useState(0);
	const [isMuted, setIsMuted] = useState(true);
	const slides = useRef([]);
	const [isAdmin, setIsAdmin] = useState(false);
	const [sheet, setSheet] = useState(null);
	const [menuOpen, setMenuOpen] = useState(false);
	const [wechatShareVideo, setWechatShareVideo] = useState(null);

	const updateVideo = (hash, changes) => setFeed(current => ({
		...current,
		videos: current.videos.map(x => (x.VideoHash === hash ? { ...x, ...changes } : x))
	}));

	const updateOwnerSubscribed = (ownerId, IsSubscribed) => setFeed(current => ({
		...current,
		videos: current.videos.map(x => (x.OwnerId === ownerId ? { ...x, IsSubscribed } : x))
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

	useLayoutEffect(() => {
		if (feed && feed.start > 0 && slides.current[feed.start]) {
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

	useEffect(() => {
		const video = feed && feed.start >= 0 && feed.videos[activeIndex];
		if (video) {
			window.history.replaceState(window.history.state, "", `${base}/v/${video.VideoHash}${window.location.search}`);
			syncWeChatMeta(video);
		}
	}, [feed, activeIndex]);

	if (!feed) {
		return <SpinnerCentered />;
	}

	if (feed.start < 0) {
		return (
			<Screen>
				<Message>
					<p>该视频为私密视频或已不可用。</p>
					<a href={`${base}/`}>{feed.isSignedIn ? "返回首页" : "登录或注册"}</a>
				</Message>
			</Screen>
		);
	}

	const activeVideo = feed.videos[activeIndex];

	const reportActive = async () => {
		setMenuOpen(false);
		if (!activeVideo) return;
		const reason = window.prompt("请描述该视频的问题：");
		if (reason === null) return;
		await authPost("http://localhost:3001/dev/reportVideo", { VideoHash: activeVideo.VideoHash, Reason: reason });
	};

	const goBack = () => {
		// Only go back in browser history when the user navigated here from within the app;
		// external entries (e.g. WeChat share/warning redirect) have idx === 0 and should go to Home.
		const canGoBackInApp = window.history.state
			&& typeof window.history.state.idx === "number"
			&& window.history.state.idx > 0;
		if (canGoBackInApp) {
			navigate(-1);
		} else {
			navigate("/");
		}
	};

	return (
		<Screen>
			<TopBar>
				<TopIconBtn type="button" onClick={goBack} aria-label="返回">
					<BackArrowIcon size={24} />
				</TopIconBtn>
				<TopRight>
					{isMuted && (
						<MutePill type="button" onClick={() => setIsMuted(false)}>
							🔇 点击开启声音
						</MutePill>
					)}
					<TopIconBtn type="button" onClick={() => navigate("/?search=1")} aria-label="搜索">
						<SearchIcon size={22} />
					</TopIconBtn>
					<TopIconBtn type="button" onClick={() => setMenuOpen(true)} aria-label="更多">
						<KebabIcon size={22} />
					</TopIconBtn>
				</TopRight>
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
							updateVideo={updateVideo}
							updateOwnerSubscribed={updateOwnerSubscribed}
							openSheet={type => setSheet({ type, hash: video.VideoHash })}
							openWeChatShare={() => setWechatShareVideo(video)}
						/>
					</Slide>
				))}
			</Feed>

			{menuOpen && activeVideo && (
				<MenuBackdrop onClick={() => setMenuOpen(false)}>
					<MenuPanel onClick={e => e.stopPropagation()}>
						<MenuItem type="button" onClick={() => { setIsMuted(m => !m); setMenuOpen(false); }}>
							<span>{isMuted ? "🔊" : "🔇"}</span>
							<span>{isMuted ? "开启声音" : "静音"}</span>
						</MenuItem>
						{feed.isSignedIn && (
							<MenuItem type="button" onClick={() => { setMenuOpen(false); setSheet({ type: "playlist", hash: activeVideo.VideoHash }); }}>
								<span>📋</span><span>保存到播放列表</span>
							</MenuItem>
						)}
						{feed.isSignedIn && (
							<MenuItem type="button" onClick={() => { setMenuOpen(false); navigate("/post"); }}>
								<span>＋</span><span>发布新视频</span>
							</MenuItem>
						)}
						{feed.isSignedIn && (
							<MenuItem type="button" onClick={() => { setMenuOpen(false); navigate("/manage"); }}>
								<span>🎬</span><span>视频管理</span>
							</MenuItem>
						)}
						{activeVideo.CanManage && (
							<MenuItem type="button" onClick={() => { setMenuOpen(false); setSheet({ type: "visibility", hash: activeVideo.VideoHash }); }}>
								<span>{activeVideo.Visibility === "public" ? "🌍" : "🔒"}</span>
								<span>可见性（当前：{activeVideo.Visibility === "public" ? "公开" : "私密"}）</span>
							</MenuItem>
						)}
						{feed.isSignedIn && (
							<MenuItem type="button" onClick={() => { setMenuOpen(false); navigate(`/watch/${activeVideo.VideoHash}`); }}>
								<span>ⓘ</span><span>查看视频详情</span>
							</MenuItem>
						)}
						{feed.isSignedIn && !activeVideo.IsMine && (
							<MenuItem type="button" onClick={reportActive}>
								<span>⚑</span><span>举报</span>
							</MenuItem>
						)}
					</MenuPanel>
				</MenuBackdrop>
			)}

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
					onChanged={Visibility => updateVideo(sheet.hash, { Visibility })}
					onClose={() => setSheet(null)}
				/>
			)}
			{sheet && sheet.type === "playlist" && (
				<PlaylistSheet
					videoHash={sheet.hash}
					onClose={() => setSheet(null)}
				/>
			)}
			{wechatShareVideo && (
				<WeChatShareOverlay
					video={wechatShareVideo}
					onClose={() => setWechatShareVideo(null)}
				/>
			)}
		</Screen>
	);
}

function Short({ video, isActive, isNear, isNext, isMuted, isSignedIn, updateVideo, updateOwnerSubscribed, openSheet, openWeChatShare }) {
	const player = useRef(null);
	const [isPaused, setIsPaused] = useState(false);
	const [notice, setNotice] = useState("");
	const hasCountedView = useRef(false);
	const [time, setTime] = useState(0);
	const [duration, setDuration] = useState(video.Duration || 0);
	const [burst, setBurst] = useState(0);
	const canShare = video.Visibility === "public";
	const canInteract = isSignedIn;
	const channel = video.OwnerName || "My Vlog";

	useEffect(() => {
		const el = player.current;
		if (!el) {
			return;
		}

		if (isActive) {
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

	const needAccount = () => setNotice("请先登录后再点赞、评论或订阅。");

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

	const toggleSubscribe = async () => {
		if (!canInteract) {
			needAccount();
			return;
		}
		if (!video.OwnerId || video.IsMine) {
			return;
		}
		const before = Boolean(video.IsSubscribed);
		const next = !before;
		updateOwnerSubscribed(video.OwnerId, next);

		const res = await authPost("http://localhost:3001/dev/toggleSubscription", {
			TargetUserId: video.OwnerId,
			Subscribed: next
		});
		if (!res || !res.success) {
			updateOwnerSubscribed(video.OwnerId, before);
		}
	};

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

	const preload = isActive || (isNext && !isSlowConnection()) ? "auto" : "metadata";

	const share = async () => {
		const url = getShareUrl(video.VideoHash);

		if (!canShare) {
			setNotice(video.CanManage
				? "这是私密视频，请先在右上角菜单设为公开。"
				: "这是私密视频，无法转发。");
			return;
		}

		if (isWeChatBrowser()) {
			syncWeChatMeta(video);
			openWeChatShare();
			return;
		}

		if (navigator.share) {
			try {
				await navigator.share({ title: video.Title, text: video.Description || video.Title, url });
				return;
			} catch {
				// Cancelled or unsupported; copy instead
			}
		}

		try {
			await navigator.clipboard.writeText(url);
			setNotice("已复制带封面的分享链接");
		} catch {
			window.prompt("复制此链接:", url);
		}
	};

	const percent = duration > 0 ? Math.min(100, (time / duration) * 100) : 0;
	const captionText = video.Description && video.Description !== video.Title
		? `${video.Title}  ${video.Description}`
		: (video.Title || video.Description || "");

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
					onError={() => setNotice("视频加载失败，请刷新重试。")}
					onPlay={onPlay}
					onPause={() => setIsPaused(isActive)}
				/>
			) : (
				<img src={video.CoverUrl} alt="" loading="lazy" />
			)}

			<BottomGradient />

			{gestures.isFast && <Speed>2× 倍速</Speed>}
			{burst > 0 && <Burst key={burst} aria-hidden="true">♥</Burst>}
			{isActive && isPaused && <PlayButton type="button" onClick={togglePlay} aria-label="播放">▶</PlayButton>}

			<Actions>
				<ActionBtn type="button" onClick={like} aria-pressed={Boolean(video.HasLiked)} aria-label="点赞">
					<HeartIcon liked={video.HasLiked} size={28} />
					<span>{video.LikeCount || 0}</span>
				</ActionBtn>
				<ActionBtn type="button" onClick={() => (canInteract ? openSheet("comments") : needAccount())} aria-label="评论">
					<CommentIcon size={28} />
					<span>{video.CommentCount || 0}</span>
				</ActionBtn>
				<ActionBtn type="button" onClick={share} aria-label="分享">
					<ShareIcon size={28} />
					<span>分享</span>
				</ActionBtn>
				<ChannelSquare
					as={video.OwnerId ? "a" : "div"}
					href={video.OwnerId ? `${base}/u/${video.OwnerId}` : undefined}
					aria-label={`${channel}的主页`}
				>
					{video.OwnerPhotoUrl ? <img src={video.OwnerPhotoUrl} alt="" /> : channel.charAt(0).toUpperCase()}
				</ChannelSquare>
			</Actions>

			<Caption>
				<CreatorRow>
					<CreatorLink
						as={video.OwnerId ? "a" : "div"}
						href={video.OwnerId ? `${base}/u/${video.OwnerId}` : undefined}
					>
						<CreatorAvatar>
							{video.OwnerPhotoUrl ? <img src={video.OwnerPhotoUrl} alt="" /> : channel.charAt(0).toUpperCase()}
						</CreatorAvatar>
						<CreatorHandle>@{channel}</CreatorHandle>
					</CreatorLink>
					{video.OwnerId && !video.IsMine && (
						<SubscribeBtn
							type="button"
							subscribed={Boolean(video.IsSubscribed)}
							onClick={toggleSubscribe}
						>
							{video.IsSubscribed ? "已订阅" : "订阅"}
						</SubscribeBtn>
					)}
				</CreatorRow>
				{captionText && <CaptionText>{captionText}</CaptionText>}
				{video.Hidden && <NoticeText>已被管理员隐藏</NoticeText>}
				{notice && <NoticeText>{notice}</NoticeText>}
			</Caption>

			{isActive && duration > 0 && (
				<ProgressWrap>
					<Progress
						type="range"
						min="0"
						max={duration}
						step="0.1"
						value={Math.min(time, duration)}
						percent={percent}
						onChange={seek}
						aria-label="播放进度"
					/>
				</ProgressWrap>
			)}
		</>
	);
}

const Screen = styled.div`
	position: fixed;
	inset: 0;
	width: 100%;
	height: 100vh;
	height: 100dvh;
	background: #000;
	color: #fff;
	z-index: 2000;

	a, a:hover, button { color: #fff; text-decoration: none; }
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
	background: #000;

	> video, > img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	> video {
		-webkit-touch-callout: none;
		-webkit-user-select: none;
		user-select: none;
	}
`;

const BottomGradient = styled.div`
	position: absolute;
	left: 0;
	right: 0;
	bottom: 0;
	height: 36%;
	background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.72) 100%);
	pointer-events: none;
`;

const TopBar = styled.div`
	position: absolute;
	top: 0;
	left: 0;
	right: 0;
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: calc(10px + env(safe-area-inset-top, 0px)) 10px 10px;
	z-index: 5;
	background: linear-gradient(180deg, rgba(0, 0, 0, 0.45) 0%, rgba(0, 0, 0, 0) 100%);
`;

const TopRight = styled.div`
	display: flex;
	align-items: center;
	gap: 6px;
`;

const TopIconBtn = styled.button`
	width: 40px;
	height: 40px;
	border-radius: 50%;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.6));
`;

const MutePill = styled.button`
	padding: 5px 10px;
	border-radius: 999px;
	background: rgba(0, 0, 0, 0.55) !important;
	font-size: 12px;
	font-weight: 500;
`;

const Speed = styled.div`
	position: absolute;
	top: 64px;
	left: 50%;
	transform: translateX(-50%);
	padding: 4px 12px;
	border-radius: 999px;
	background: rgba(0, 0, 0, 0.65);
	font-size: 13px;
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
	color: #ff0000;
	pointer-events: none;
	opacity: 0;
	animation: ${pop} 0.8s ease-out;
`;

const PlayButton = styled.button`
	position: absolute;
	top: 50%;
	left: 50%;
	transform: translate(-50%, -50%);
	width: 68px;
	height: 68px;
	border-radius: 50%;
	background: rgba(0, 0, 0, 0.45) !important;
	font-size: 2rem;
	display: flex;
	align-items: center;
	justify-content: center;
	padding-left: 4px;
`;

const Actions = styled.div`
	position: absolute;
	right: 12px;
	bottom: 26px;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 18px;
	z-index: 3;
`;

const ActionBtn = styled.button`
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 4px;
	padding: 0;
	filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.65));

	span {
		font-size: 12px;
		font-weight: 500;
		line-height: 1.1;
	}
`;

const ChannelSquare = styled.div`
	width: 38px;
	height: 38px;
	border-radius: 8px;
	border: 1.5px solid rgba(255, 255, 255, 0.9);
	background: #222;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 15px;
	font-weight: 700;
	overflow: hidden;

	img { width: 100%; height: 100%; object-fit: cover; }
`;

const Caption = styled.div`
	position: absolute;
	left: 14px;
	right: 76px;
	bottom: 24px;
	z-index: 3;
`;

const CreatorRow = styled.div`
	display: flex;
	align-items: center;
	gap: 8px;
	margin-bottom: 8px;
`;

const CreatorLink = styled.div`
	display: inline-flex;
	align-items: center;
	gap: 8px;
	min-width: 0;
`;

const CreatorAvatar = styled.div`
	flex-shrink: 0;
	width: 36px;
	height: 36px;
	border-radius: 50%;
	background: #333;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 14px;
	font-weight: 700;
	overflow: hidden;

	img { width: 100%; height: 100%; object-fit: cover; }
`;

const CreatorHandle = styled.strong`
	font-size: 14px;
	font-weight: 600;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
	text-shadow: 0 1px 2px rgba(0, 0, 0, 0.7);
`;

const SubscribeBtn = styled.button`
	flex-shrink: 0;
	padding: 6px 14px;
	border-radius: 999px;
	font-size: 13px;
	font-weight: 600;
	line-height: 1.2;
	background: ${props => (props.subscribed ? "rgba(255, 255, 255, 0.22)" : "#ffffff")} !important;
	color: ${props => (props.subscribed ? "#ffffff" : "#0f0f0f")} !important;
`;

const CaptionText = styled.p`
	margin: 0;
	font-size: 14px;
	line-height: 1.38;
	text-shadow: 0 1px 2px rgba(0, 0, 0, 0.7);
	display: -webkit-box;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
	overflow: hidden;
	word-break: break-word;
`;

const NoticeText = styled.div`
	margin-top: 6px;
	font-size: 12px;
	color: #ffd166;
	text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
`;

const ProgressWrap = styled.div`
	position: absolute;
	left: 12px;
	right: 12px;
	bottom: 2px;
	z-index: 4;
	display: flex;
	align-items: center;
	height: 18px;
`;

const Progress = styled.input`
	-webkit-appearance: none;
	appearance: none;
	width: 100%;
	height: 3px;
	border-radius: 2px;
	outline: none;
	touch-action: none;
	background: ${props => `linear-gradient(to right, #ff0000 0%, #ff0000 ${props.percent}%, rgba(255, 255, 255, 0.35) ${props.percent}%, rgba(255, 255, 255, 0.35) 100%)`};

	&::-webkit-slider-thumb {
		-webkit-appearance: none;
		appearance: none;
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: #ff0000;
		cursor: pointer;
	}

	&::-moz-range-thumb {
		width: 12px;
		height: 12px;
		border: 0;
		border-radius: 50%;
		background: #ff0000;
		cursor: pointer;
	}
`;

const MenuBackdrop = styled.div`
	position: absolute;
	inset: 0;
	z-index: 10;
	background: rgba(0, 0, 0, 0.45);
	display: flex;
	align-items: flex-end;
	justify-content: center;
`;

const MenuPanel = styled.div`
	width: 100%;
	max-width: 520px;
	background: #212121;
	color: #fff;
	border-radius: 16px 16px 0 0;
	padding: 12px 0 calc(16px + env(safe-area-inset-bottom, 0px));
`;

const MenuItem = styled.button`
	display: flex;
	align-items: center;
	gap: 12px;
	width: 100%;
	padding: 13px 20px;
	font-size: 15px;
	text-align: left;

	&:hover {
		background: rgba(255, 255, 255, 0.08);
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
