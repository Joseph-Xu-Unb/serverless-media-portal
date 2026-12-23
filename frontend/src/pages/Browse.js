import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import styled from "styled-components";
import SpinnerCentered from "../components/SpinnerCentered";
import { authGet } from "../lib/auth-fetch";
import { CompassIcon, KebabIcon, ShortsBrandIcon } from "../components/YouTubeIcons";
import PlaylistSheet from "../components/PlaylistSheet";
import WeChatShareOverlay from "../components/WeChatShareOverlay";
import { getShareUrl, isWeChatBrowser, syncWeChatMeta } from "../lib/share-video";

const PageWrapper = styled.div`
	padding: 0 0 24px;
`;

const ChipsBar = styled.div`
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 4px 14px 12px;
	overflow-x: auto;
	scrollbar-width: none;
	-webkit-overflow-scrolling: touch;

	&::-webkit-scrollbar {
		display: none;
	}
`;

const ExploreBtn = styled.button`
	flex-shrink: 0;
	height: 32px;
	padding: 0 11px;
	border: 0;
	border-radius: 8px;
	background: var(--bg-elevated);
	color: var(--text-primary);
	display: inline-flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;
`;

const Chip = styled.button`
	flex-shrink: 0;
	height: 32px;
	padding: 0 13px;
	border: 0;
	border-radius: 8px;
	font-size: 14px;
	font-weight: ${props => (props.active ? 600 : 500)};
	background: ${props => (props.active ? "var(--chip-active-bg)" : "var(--bg-elevated)")};
	color: ${props => (props.active ? "var(--chip-active-text)" : "var(--text-primary)")};
	cursor: pointer;
	white-space: nowrap;
	transition: background 0.15s ease;
`;

const SectionHeader = styled.div`
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 6px 14px 12px;
`;

const SectionTitle = styled.div`
	display: flex;
	align-items: center;
	gap: 8px;
	font-size: 20px;
	font-weight: 700;
	color: var(--text-primary);
	letter-spacing: -0.02em;
`;

const MenuButton = styled.button`
	width: 34px;
	height: 34px;
	border: 0;
	border-radius: 50%;
	background: transparent;
	color: var(--text-primary);
	display: inline-flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;

	&:hover {
		background: var(--bg-elevated);
	}
`;

const ShortsGrid = styled.div`
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 10px;
	padding: 0 14px;

	@media (min-width: 640px) {
		grid-template-columns: repeat(auto-fill, minmax(185px, 1fr));
		gap: 14px;
	}
`;

const Card = styled.div`
	position: relative;
	aspect-ratio: 9 / 15.5;
	border-radius: 12px;
	overflow: hidden;
	background: #141414;
	cursor: pointer;
`;

const CardLink = styled(Link)`
	display: block;
	width: 100%;
	height: 100%;
	text-decoration: none !important;
	color: #fff !important;
`;

const ThumbImg = styled.img`
	width: 100%;
	height: 100%;
	object-fit: cover;
	display: block;
`;

const LatestBadge = styled.span`
	position: absolute;
	top: 8px;
	left: 8px;
	background: rgba(0, 0, 0, 0.65);
	color: #fff;
	font-size: 11px;
	font-weight: 600;
	padding: 2px 6px;
	border-radius: 4px;
	line-height: 1.3;
	pointer-events: none;
`;

const CardKebab = styled.button`
	position: absolute;
	top: 6px;
	right: 4px;
	width: 30px;
	height: 30px;
	border: 0;
	border-radius: 50%;
	background: transparent;
	color: #fff;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;
	filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.75));
	z-index: 2;
`;

const CardScrim = styled.div`
	position: absolute;
	left: 0;
	right: 0;
	bottom: 0;
	padding: 36px 10px 10px;
	background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.82) 100%);
	pointer-events: none;
`;

const CardTitle = styled.div`
	color: #fff;
	font-size: 14px;
	font-weight: 600;
	line-height: 1.32;
	text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
	display: -webkit-box;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
	overflow: hidden;
	word-break: break-word;
`;

const SearchBanner = styled.div`
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 4px 14px 10px;
	font-size: 13px;
	color: var(--text-secondary);

	button {
		border: 0;
		background: transparent;
		color: var(--accent);
		font-weight: 600;
		cursor: pointer;
	}
`;

const EmptyState = styled.div`
	text-align: center;
	padding: 48px 20px;
	color: var(--text-secondary);
	font-size: 14px;
`;

const SheetBackdrop = styled.div`
	position: fixed;
	inset: 0;
	z-index: 1600;
	background: rgba(0, 0, 0, 0.45);
	display: flex;
	align-items: flex-end;
	justify-content: center;
`;

const SheetPanel = styled.div`
	width: 100%;
	max-width: 520px;
	background: var(--bg-surface);
	color: var(--text-primary);
	border-radius: 16px 16px 0 0;
	padding: 12px 0 calc(16px + env(safe-area-inset-bottom, 0px));
`;

const SheetItem = styled.button`
	display: flex;
	align-items: center;
	gap: 12px;
	width: 100%;
	padding: 13px 20px;
	border: 0;
	background: transparent;
	color: var(--text-primary);
	font-size: 15px;
	text-align: left;
	cursor: pointer;

	&:hover {
		background: var(--bg-elevated);
	}
`;

const BUILTIN_CHIPS = ["全部", "最新", "热门"];

export default function Browse() {
	const [searchParams] = useSearchParams();
	const navigate = useNavigate();
	const [isLoading, setIsLoading] = useState(true);
	const [videos, setVideos] = useState([]);
	const [selectedChip, setSelectedChip] = useState("全部");
	const [activeMenuVideo, setActiveMenuVideo] = useState(null);
	const [playlistVideoHash, setPlaylistVideoHash] = useState(null);
	const [wechatShareVideo, setWechatShareVideo] = useState(null);
	const [sectionMenuOpen, setSectionMenuOpen] = useState(false);

	const searchQuery = (searchParams.get("q") || "").trim();

	useEffect(() => {
		loadVideos();
	}, []);

	const loadVideos = async () => {
		setIsLoading(true);
		const res = await authGet("http://localhost:3001/dev/listAllVideosForUser");
		if (res && res.videos) {
			setVideos(res.videos);
		}
		setIsLoading(false);
	};

	const sortedVideos = useMemo(
		() => [...videos].sort((a, b) => (a.VideoDate < b.VideoDate ? 1 : -1)),
		[videos]
	);

	const chips = useMemo(() => {
		const tagSet = new Set();
		sortedVideos.forEach(v => {
			if (v.Category) tagSet.add(v.Category);
			if (Array.isArray(v.Tags)) {
				v.Tags.forEach(t => {
					if (t !== "Admin" && t !== "Member") {
						tagSet.add(t);
					}
				});
			}
		});
		return [...BUILTIN_CHIPS, ...Array.from(tagSet).sort()];
	}, [sortedVideos]);

	const filteredVideos = useMemo(() => {
		const q = searchQuery.toLowerCase();
		let list = sortedVideos.filter(v => {
			const matchesSearch = !q
				|| (v.Title && v.Title.toLowerCase().includes(q))
				|| (v.Description && v.Description.toLowerCase().includes(q))
				|| (v.OwnerName && v.OwnerName.toLowerCase().includes(q));
			if (!matchesSearch) return false;

			if (selectedChip === "全部" || selectedChip === "最新" || selectedChip === "热门") {
				return true;
			}
			return v.Category === selectedChip || (Array.isArray(v.Tags) && v.Tags.includes(selectedChip));
		});

		if (selectedChip === "热门") {
			list = [...list].sort((a, b) => ((b.LikeCount || 0) + (b.ViewCount || 0)) - ((a.LikeCount || 0) + (a.ViewCount || 0)));
		}
		return list;
	}, [sortedVideos, searchQuery, selectedChip]);

	const shareVideo = async video => {
		const url = getShareUrl(video.VideoHash);
		setActiveMenuVideo(null);
		if (isWeChatBrowser()) {
			syncWeChatMeta(video);
			setWechatShareVideo(video);
			return;
		}
		if (navigator.share) {
			try {
				await navigator.share({ title: video.Title, text: video.Description || video.Title, url });
				return;
			} catch {
				// fall through to copy
			}
		}
		try {
			await navigator.clipboard.writeText(url);
		} catch {
			window.prompt("复制带封面的分享链接:", url);
		}
	};

	return (
		<PageWrapper>
			<ChipsBar>
				<ExploreBtn
					type="button"
					onClick={() => window.dispatchEvent(new Event("smp:open-drawer"))}
					aria-label="探索与菜单"
				>
					<CompassIcon />
				</ExploreBtn>
				{chips.map(chip => (
					<Chip
						key={chip}
						type="button"
						active={selectedChip === chip}
						onClick={() => setSelectedChip(chip)}
					>
						{chip}
					</Chip>
				))}
			</ChipsBar>

			{searchQuery && (
				<SearchBanner>
					<span>搜索：“{searchQuery}”（{filteredVideos.length} 条结果）</span>
					<button type="button" onClick={() => navigate("/")}>清除</button>
				</SearchBanner>
			)}

			<SectionHeader>
				<SectionTitle>
					<ShortsBrandIcon size={24} />
					<span>Shorts</span>
				</SectionTitle>
				<MenuButton type="button" onClick={() => setSectionMenuOpen(true)} aria-label="更多操作">
					<KebabIcon size={20} />
				</MenuButton>
			</SectionHeader>

			{isLoading ? (
				<SpinnerCentered />
			) : filteredVideos.length === 0 ? (
				<EmptyState>
					{sortedVideos.length === 0
						? "还没有视频，点击左上角指南针菜单发布第一个视频吧。"
						: "没有找到匹配的视频。"}
				</EmptyState>
			) : (
				<ShortsGrid>
					{filteredVideos.map((video, idx) => (
						<Card key={video.VideoHash}>
							<CardLink to={`/v/${video.VideoHash}`}>
								<ThumbImg src={video.CoverUrl} alt={video.Title} loading="lazy" />
								{idx < 6 && <LatestBadge>最新</LatestBadge>}
								<CardScrim>
									<CardTitle>{video.Title || video.Description || "无标题视频"}</CardTitle>
								</CardScrim>
							</CardLink>
							<CardKebab
								type="button"
								aria-label="视频选项"
								onClick={e => {
									e.preventDefault();
									e.stopPropagation();
									setActiveMenuVideo(video);
								}}
							>
								<KebabIcon size={18} />
							</CardKebab>
						</Card>
					))}
				</ShortsGrid>
			)}

			{sectionMenuOpen && (
				<SheetBackdrop onClick={() => setSectionMenuOpen(false)}>
					<SheetPanel onClick={e => e.stopPropagation()}>
						<SheetItem type="button" onClick={() => { setSectionMenuOpen(false); navigate("/post"); }}>
							<span>＋</span><span>发布新视频</span>
						</SheetItem>
						<SheetItem type="button" onClick={() => { setSectionMenuOpen(false); loadVideos(); }}>
							<span>↻</span><span>刷新列表</span>
						</SheetItem>
					</SheetPanel>
				</SheetBackdrop>
			)}

			{activeMenuVideo && (
				<SheetBackdrop onClick={() => setActiveMenuVideo(null)}>
					<SheetPanel onClick={e => e.stopPropagation()}>
						<SheetItem type="button" onClick={() => { const h = activeMenuVideo.VideoHash; setActiveMenuVideo(null); setPlaylistVideoHash(h); }}>
							<span>📋</span><span>保存到播放列表</span>
						</SheetItem>
						<SheetItem type="button" onClick={() => shareVideo(activeMenuVideo)}>
							<span>↗</span><span>分享链接</span>
						</SheetItem>
						<SheetItem type="button" onClick={() => { const h = activeMenuVideo.VideoHash; setActiveMenuVideo(null); navigate(`/watch/${h}`); }}>
							<span>ⓘ</span><span>查看详情</span>
						</SheetItem>
						{activeMenuVideo.CanManage && (
							<SheetItem type="button" onClick={() => { setActiveMenuVideo(null); navigate("/manage"); }}>
								<span>🎬</span><span>管理视频</span>
							</SheetItem>
						)}
						{activeMenuVideo.OwnerId && (
							<SheetItem type="button" onClick={() => { const id = activeMenuVideo.OwnerId; setActiveMenuVideo(null); navigate(`/u/${id}`); }}>
								<span>👤</span><span>查看作者主页</span>
							</SheetItem>
						)}
					</SheetPanel>
				</SheetBackdrop>
			)}

			{playlistVideoHash && (
				<PlaylistSheet videoHash={playlistVideoHash} onClose={() => setPlaylistVideoHash(null)} />
			)}

			{wechatShareVideo && (
				<WeChatShareOverlay video={wechatShareVideo} onClose={() => setWechatShareVideo(null)} />
			)}
		</PageWrapper>
	);
}
