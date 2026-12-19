import React, { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import styled from "styled-components";
import SpinnerCentered from "../components/SpinnerCentered";
import VideoThumbnail from "../components/VideoThumbnail";
import { authGet } from "../lib/auth-fetch";
import convertSecondsToMinutes from "../lib/convert-seconds-to-minutes";

const PageWrapper = styled.div`
	max-width: 1400px;
	margin: 0 auto;
	padding: 1.75rem 1.25rem 3rem;
`;

const FeaturedBanner = styled.div`
	position: relative;
	display: grid;
	grid-template-columns: 1.2fr 1fr;
	gap: 1.5rem;
	background: var(--bg-surface);
	border: 1px solid var(--border-color);
	border-radius: 16px;
	overflow: hidden;
	box-shadow: var(--card-shadow);
	margin-bottom: 2rem;

	@media (max-width: 900px) {
		grid-template-columns: 1fr;
	}
`;

const FeaturedThumb = styled.div`
	position: relative;
	background: #000;
	aspect-ratio: 16 / 9;

	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
`;

const FeaturedBadge = styled.span`
	position: absolute;
	top: 12px;
	left: 12px;
	background: var(--accent);
	color: #fff;
	font-size: 0.75rem;
	font-weight: 700;
	text-transform: uppercase;
	letter-spacing: 0.05em;
	padding: 4px 10px;
	border-radius: 999px;
`;

const FeaturedContent = styled.div`
	display: flex;
	flex-direction: column;
	justify-content: center;
	padding: 1.5rem 1.5rem 1.5rem 0.5rem;

	@media (max-width: 900px) {
		padding: 0 1.25rem 1.5rem;
	}
`;

const FeaturedTitle = styled.h1`
	font-size: 1.6rem;
	font-weight: 700;
	color: var(--text-primary);
	margin: 0 0 0.5rem;
	letter-spacing: -0.02em;
`;

const FeaturedMeta = styled.div`
	font-size: 0.85rem;
	color: var(--text-muted);
	margin-bottom: 0.75rem;
`;

const FeaturedDesc = styled.p`
	font-size: 0.95rem;
	color: var(--text-secondary);
	margin: 0 0 1.25rem;
	display: -webkit-box;
	-webkit-line-clamp: 3;
	-webkit-box-orient: vertical;
	overflow: hidden;
`;

const WatchButton = styled(Link)`
	display: inline-block;
	align-self: flex-start;
	background: var(--accent);
	color: #fff;
	font-weight: 600;
	font-size: 0.9rem;
	padding: 0.6rem 1.25rem;
	border-radius: 8px;
	text-decoration: none;
	transition: background 0.2s ease;

	&:hover {
		background: var(--accent-hover);
		color: #fff;
		text-decoration: none;
	}
`;

const ControlsBar = styled.div`
	display: flex;
	flex-wrap: wrap;
	gap: 1rem;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 1.25rem;
`;

const SearchInput = styled.input`
	flex: 1;
	min-width: 240px;
	max-width: 400px;
	padding: 0.55rem 0.9rem;
	border-radius: 8px;
	border: 1px solid var(--border-color);
	background: var(--bg-surface);
	color: var(--text-primary);
	font-size: 0.925rem;

	&:focus {
		outline: none;
		border-color: var(--accent);
	}
`;

const TagRow = styled.div`
	display: flex;
	flex-wrap: wrap;
	gap: 0.5rem;
`;

const TagPill = styled.button`
	padding: 0.35rem 0.8rem;
	border-radius: 999px;
	font-size: 0.8rem;
	font-weight: 600;
	cursor: pointer;
	border: 1px solid ${(props) => (props.active ? "var(--accent)" : "var(--border-color)")};
	background: ${(props) => (props.active ? "var(--accent)" : "var(--bg-surface)")};
	color: ${(props) => (props.active ? "#fff" : "var(--text-secondary)")};
	transition: all 0.15s ease;

	&:hover {
		border-color: var(--accent);
	}
`;

const HeaderRow = styled.div`
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	margin-bottom: 1.25rem;
	padding-bottom: 0.75rem;
	border-bottom: 1px solid var(--border-color);
`;

const PageTitle = styled.h2`
	font-size: 1.35rem;
	font-weight: 700;
	margin: 0;
	color: var(--text-primary);
	letter-spacing: -0.02em;
`;

const VideoCount = styled.span`
	font-size: 0.875rem;
	color: var(--text-muted);
`;

const VideoGrid = styled.div`
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
	gap: 1.5rem;
`;

const EmptyState = styled.div`
	text-align: center;
	padding: 4rem 1rem;
	color: var(--text-muted);
	background: var(--bg-surface);
	border: 1px solid var(--border-color);
	border-radius: 12px;
`;

export default function Browse() {
	const [searchParams] = useSearchParams();
	const [isLoading, setIsLoading] = useState(true);
	const [videos, setVideos] = useState([]);
	const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") || "");
	const [selectedTag, setSelectedTag] = useState("All");

	useEffect(() => {
		setSearchQuery(searchParams.get("q") || "");
	}, [searchParams]);

	useEffect(() => {
		loadVideos();
	}, []);

	const loadVideos = async () => {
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

	const allTags = useMemo(() => {
		const tagSet = new Set();
		sortedVideos.forEach((v) => {
			if (v.Category) tagSet.add(v.Category);
			if (Array.isArray(v.Tags)) {
				v.Tags.forEach((t) => tagSet.add(t));
			}
		});
		return ["All", ...Array.from(tagSet).sort()];
	}, [sortedVideos]);

	const filteredVideos = useMemo(() => {
		const q = searchQuery.trim().toLowerCase();
		return sortedVideos.filter((v) => {
			const matchesTag =
				selectedTag === "All" ||
				v.Category === selectedTag ||
				(Array.isArray(v.Tags) && v.Tags.includes(selectedTag));
			const matchesSearch =
				!q ||
				(v.Title && v.Title.toLowerCase().includes(q)) ||
				(v.Description && v.Description.toLowerCase().includes(q)) ||
				(v.Channel && v.Channel.toLowerCase().includes(q));
			return matchesTag && matchesSearch;
		});
	}, [sortedVideos, searchQuery, selectedTag]);

	const featuredVideo = sortedVideos[0];

	return (
		<PageWrapper>
			{isLoading ? (
				<SpinnerCentered />
			) : (
				<>
					{featuredVideo && !searchQuery && selectedTag === "All" && (
						<FeaturedBanner>
							<FeaturedThumb>
								<img
									src={`https://${process.env.REACT_APP_imageCloudfrontDomain}/${featuredVideo.ThumbnailName}`}
									alt={featuredVideo.Title}
								/>
								<FeaturedBadge>Latest</FeaturedBadge>
							</FeaturedThumb>
							<FeaturedContent>
								<FeaturedTitle>{featuredVideo.Title}</FeaturedTitle>
								<FeaturedMeta>
									{featuredVideo.VideoDate} • {convertSecondsToMinutes(featuredVideo.Duration)}
								</FeaturedMeta>
								{featuredVideo.Description && (
									<FeaturedDesc>{featuredVideo.Description}</FeaturedDesc>
								)}
								<WatchButton to={`/watch/${featuredVideo.VideoHash}`}>
									▶ Watch Now
								</WatchButton>
							</FeaturedContent>
						</FeaturedBanner>
					)}

					<ControlsBar>
						<SearchInput
							type="search"
							placeholder="Search videos by title or description..."
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
						/>
						{allTags.length > 1 && (
							<TagRow>
								{allTags.map((tag) => (
									<TagPill
										key={tag}
										active={selectedTag === tag}
										onClick={() => setSelectedTag(tag)}
									>
										{tag}
									</TagPill>
								))}
							</TagRow>
						)}
					</ControlsBar>

					<HeaderRow>
						<PageTitle>
							{selectedTag === "All" ? "All Videos" : `Tag: ${selectedTag}`}
						</PageTitle>
						<VideoCount>
							{filteredVideos.length} {filteredVideos.length === 1 ? "video" : "videos"}
						</VideoCount>
					</HeaderRow>

					{filteredVideos.length === 0 ? (
						<EmptyState>
							{sortedVideos.length === 0
								? "No videos available yet. Upload one from the Upload page!"
								: "No videos match your search or filter."}
						</EmptyState>
					) : (
						<VideoGrid>
							{filteredVideos.map((video) => (
								<VideoThumbnail
									key={video.VideoHash}
									videoHash={video.VideoHash}
									title={video.Title}
									date={video.VideoDate}
									thumbnailName={video.ThumbnailName}
									duration={video.Duration}
									channel={video.Channel}
									category={video.Category}
								/>
							))}
						</VideoGrid>
					)}
				</>
			)}
		</PageWrapper>
	);
}
