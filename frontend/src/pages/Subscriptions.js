import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import styled from "styled-components";
import SpinnerCentered from "../components/SpinnerCentered";
import { authGet } from "../lib/auth-fetch";
import { ShortsBrandIcon } from "../components/YouTubeIcons";

const PageWrapper = styled.div`
	padding: 6px 0 24px;
`;

const ChannelStrip = styled.div`
	display: flex;
	gap: 14px;
	padding: 8px 14px 14px;
	overflow-x: auto;
	border-bottom: 1px solid var(--border-color);
	scrollbar-width: none;

	&::-webkit-scrollbar {
		display: none;
	}
`;

const ChannelBtn = styled.button`
	flex-shrink: 0;
	width: 64px;
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 6px;
	border: 0;
	background: transparent;
	color: var(--text-primary);
	padding: 0;
	cursor: pointer;
`;

const ChannelAvatar = styled.div`
	width: 52px;
	height: 52px;
	border-radius: 50%;
	overflow: hidden;
	background: var(--bg-elevated);
	border: 2px solid ${props => (props.active ? "var(--accent)" : "transparent")};
	display: flex;
	align-items: center;
	justify-content: center;
	font-weight: 700;
	font-size: 18px;
	color: var(--text-primary);

	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
`;

const ChannelName = styled.span`
	width: 100%;
	font-size: 12px;
	color: var(--text-secondary);
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
	text-align: center;
`;

const SectionHeader = styled.div`
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 14px 14px 12px;
	font-size: 18px;
	font-weight: 700;
	color: var(--text-primary);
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

const Card = styled(Link)`
	position: relative;
	display: block;
	aspect-ratio: 9 / 15.5;
	border-radius: 12px;
	overflow: hidden;
	background: #141414;
	text-decoration: none !important;
	color: #fff !important;

	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
`;

const CardScrim = styled.div`
	position: absolute;
	left: 0;
	right: 0;
	bottom: 0;
	padding: 36px 10px 10px;
	background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.82) 100%);
`;

const CardTitle = styled.div`
	color: #fff;
	font-size: 14px;
	font-weight: 600;
	line-height: 1.32;
	display: -webkit-box;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
	overflow: hidden;
`;

const EmptyState = styled.div`
	text-align: center;
	padding: 56px 24px;
	color: var(--text-secondary);
	font-size: 14px;

	a {
		display: inline-block;
		margin-top: 14px;
		padding: 8px 18px;
		border-radius: 999px;
		background: var(--chip-active-bg);
		color: var(--chip-active-text) !important;
		text-decoration: none;
		font-weight: 600;
	}
`;

export default function Subscriptions() {
	const [isLoading, setIsLoading] = useState(true);
	const [channels, setChannels] = useState([]);
	const [videos, setVideos] = useState([]);
	const [selectedChannel, setSelectedChannel] = useState("all");

	useEffect(() => {
		authGet("http://localhost:3001/dev/listSubscriptions").then(res => {
			if (res && res.success) {
				setChannels(res.channels || []);
				setVideos(res.videos || []);
			}
			setIsLoading(false);
		});
	}, []);

	if (isLoading) {
		return <SpinnerCentered />;
	}

	if (channels.length === 0) {
		return (
			<EmptyState>
				<p>你还没有订阅任何频道。</p>
				<p>在 Shorts 播放页点击“订阅”即可在这里看到他们的最新视频。</p>
				<Link to="/">去首页看看</Link>
			</EmptyState>
		);
	}

	const visibleVideos = selectedChannel === "all"
		? videos
		: videos.filter(v => v.OwnerId === selectedChannel);

	return (
		<PageWrapper>
			<ChannelStrip>
				<ChannelBtn type="button" onClick={() => setSelectedChannel("all")}>
					<ChannelAvatar active={selectedChannel === "all"}>全部</ChannelAvatar>
					<ChannelName>全部频道</ChannelName>
				</ChannelBtn>
				{channels.map(ch => (
					<ChannelBtn key={ch.UserId} type="button" onClick={() => setSelectedChannel(ch.UserId)}>
						<ChannelAvatar active={selectedChannel === ch.UserId}>
							{ch.PhotoUrl ? <img src={ch.PhotoUrl} alt="" /> : (ch.DisplayName || "?").charAt(0).toUpperCase()}
						</ChannelAvatar>
						<ChannelName>{ch.DisplayName}</ChannelName>
					</ChannelBtn>
				))}
			</ChannelStrip>

			<SectionHeader>
				<ShortsBrandIcon size={22} />
				<span>订阅动态</span>
			</SectionHeader>

			{visibleVideos.length === 0 ? (
				<EmptyState>该频道暂时还没有公开视频。</EmptyState>
			) : (
				<ShortsGrid>
					{visibleVideos.map(video => (
						<Card key={video.VideoHash} to={`/v/${video.VideoHash}`}>
							<img src={video.CoverUrl} alt={video.Title} loading="lazy" />
							<CardScrim>
								<CardTitle>{video.Title || video.Description || "无标题视频"}</CardTitle>
							</CardScrim>
						</Card>
					))}
				</ShortsGrid>
			)}
		</PageWrapper>
	);
}
