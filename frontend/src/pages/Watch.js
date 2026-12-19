import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Col, Row } from "react-bootstrap";
import styled from "styled-components/macro";
import SpinnerCentered from "../components/SpinnerCentered";
import { VideoPlayer } from "../components/VideoPlayer";
import { authGet } from "../lib/auth-fetch";
import getDateString from "../lib/get-date-string";
import { RelatedVideosPane } from "../components/RelatedVideosPane";
import { CommentPane } from "../components/CommentPane";
import EditVideoButtons from "../components/EditVideoButtons";
import VideoContext from "../components/VideoContext";
import isUserAdmin from "../lib/is-user-admin";
import { AiInsightsPanel } from "../components/AiInsightsPanel";

const VideoMetadataContainer = styled.div`
	background-color: var(--bg-surface);
	border: 1px solid var(--border-color);
	border-radius: 12px;
	padding: 0.75em 1.25em 1.25em;
	margin-top: 12px;
	box-shadow: var(--card-shadow);
`;

const VideoTitle = styled.div`
	font-weight: 600;
	font-size: 1.3em;
	line-height: 1.6;
	margin-top: 4px;
`;

const ViewCounterContainer = styled.div`
	display: flex;
	margin-left: auto;
	margin-top: 4px;
`;

const ViewCounter = styled.div`
	font-weight: 600;
	font-size: 1.3em;
	line-height: 1.6;
	color: #8c8fa4;
	font-size: 1.1em;
`;

const VideoDate = styled.div`
	font-weight: 600;
	font-size: 1em;
	color: #8c8fa4;
`;

const VideoDescription = styled.div`
	font-size: 0.95em;
	margin-top: 16px;
	letter-spacing: -0.02em;
	padding-right: 2em;
`;

export default function Watch() {
	const [video, setVideo] = useState({});
	const { videoHash } = useParams();
	const [isLoading, setIsLoading] = useState(true);
	const [isUserAnAdmin, setIsUserAnAdmin] = useState(false);
	const [likes, setLikes] = useState(0);
	const [hasLiked, setHasLiked] = useState(false);
	const [copied, setCopied] = useState(false);
	const isWeChat = /micromessenger/i.test(navigator.userAgent);

	const handleShare = async () => {
		const shareUrl = `${window.location.origin}/share?videoHash=${videoHash}`;
		const isWeChat = /micromessenger/i.test(navigator.userAgent);
		if (navigator.share && !isWeChat) {
			try {
				await navigator.share({
					title: video.Title || "Watch Video",
					text: video.Description || video.Title,
					url: shareUrl
				});
				return;
			} catch {
				// Fall back to clipboard
			}
		}
		try {
			await navigator.clipboard.writeText(shareUrl);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch {
			window.prompt("Copy link to share in WeChat:", shareUrl);
		}
	};

	useEffect(() => {
		if (videoHash) {
			const savedLikes = parseInt(localStorage.getItem(`smp_likes_${videoHash}`) || "0", 10);
			const savedHasLiked = localStorage.getItem(`smp_liked_${videoHash}`) === "1";
			setLikes(savedLikes);
			setHasLiked(savedHasLiked);
		}
	}, [videoHash]);

	const handleLike = () => {
		const nextLiked = !hasLiked;
		const nextLikes = Math.max(0, likes + (nextLiked ? 1 : -1));
		setHasLiked(nextLiked);
		setLikes(nextLikes);
		localStorage.setItem(`smp_likes_${videoHash}`, String(nextLikes));
		localStorage.setItem(`smp_liked_${videoHash}`, nextLiked ? "1" : "0");
	};

	useEffect(() => {
		checkUserPrivledgeLevel();
	}, []);

	useEffect(() => {
		setIsLoading(true);
		getVideo();
	}, [videoHash]);

	const checkUserPrivledgeLevel = async () => {
		setIsUserAnAdmin(await isUserAdmin());
	};

	const getVideo = async () => {
		if(videoHash) {
			const res = await authGet(`http://localhost:3001/dev/getVideo?videoHash=${videoHash}`);
			if (res.success) {
				setIsLoading(false);
				setVideo(res.video);
			}
		}
	};

	return (
		<>
			{isLoading ? (
				<SpinnerCentered />
			) : (
				<VideoContext.Provider value={{ video, setVideo }}>
					<Row className="pt-4 px-2">
						<Col lg={9} xs={12}>
							<VideoPlayer />

							<VideoMetadataContainer>
								<div className="d-flex">
									<VideoTitle>{video.Title}</VideoTitle>
									<ViewCounterContainer>
										{!isWeChat && (
											<button
												onClick={handleShare}
												style={{
													background: "var(--bg-elevated)",
													color: "var(--text-primary)",
													border: "1px solid var(--border-color)",
													borderRadius: "999px",
													padding: "4px 12px",
													fontSize: "0.85rem",
													fontWeight: 600,
													marginRight: "8px",
													cursor: "pointer"
												}}
											>
												{copied ? "✓ Copied" : "↗ Share"}
											</button>
										)}
										<button
											onClick={handleLike}
											style={{
												background: hasLiked ? "var(--accent)" : "var(--bg-elevated)",
												color: hasLiked ? "#fff" : "var(--text-primary)",
												border: "1px solid var(--border-color)",
												borderRadius: "999px",
												padding: "4px 12px",
												fontSize: "0.85rem",
												fontWeight: 600,
												marginRight: "12px",
												cursor: "pointer"
											}}
										>
											{hasLiked ? "👍 Liked" : "👍 Like"} ({likes})
										</button>
										<ViewCounter>
											{`${video.ViewCount || 0} `}
											{video.ViewCount == 1 ? "view" : "views"}
										</ViewCounter>
									</ViewCounterContainer>
								</div>

								<VideoDate>{getDateString(video.VideoDate)}</VideoDate>

								<div className="d-flex justify-content-between align-items-end">
									<VideoDescription>{video.Description}</VideoDescription>
									<EditVideoButtons isUserAnAdmin={isUserAnAdmin} />
								</div>
							</VideoMetadataContainer>

							<AiInsightsPanel />

							<CommentPane 
								videoHash={videoHash} 
								isUserAnAdmin={isUserAnAdmin}
							/>
						</Col>
						<Col lg={3} xs={12} className="pl-1">
							<RelatedVideosPane />
						</Col>
					</Row>
				</VideoContext.Provider>
			)}
		</>
	);
}
