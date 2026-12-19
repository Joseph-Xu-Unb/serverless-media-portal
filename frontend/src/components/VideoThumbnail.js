import React, { useState } from "react";
import { Link } from "react-router-dom";
import styled from "styled-components/macro";
import convertSecondsToMinutes from "../lib/convert-seconds-to-minutes";

export default function VideoThumbnail({
	videoHash,
	title,
	date,
	thumbnailName,
	duration,
	channel = "My Vlog",
	category
}) {
	const [copied, setCopied] = useState(false);
	const isWeChat = /micromessenger/i.test(navigator.userAgent);

	const handleShare = async (e) => {
		e.preventDefault();
		e.stopPropagation();
		const shareUrl = `${window.location.origin}/share?videoHash=${videoHash}`;
		const isWeChat = /micromessenger/i.test(navigator.userAgent);

		if (navigator.share && !isWeChat) {
			try {
				await navigator.share({ title, text: `${title} — ${channel}`, url: shareUrl });
				return;
			} catch {
				// User cancelled or share failed; fall back to clipboard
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

	const initial = (channel || "V").charAt(0).toUpperCase();

	return (
		<Card>
			<WrapperLink to={`/watch/${videoHash}`}>
				<ThumbnailImageContainer>
					<img
						src={`https://${process.env.REACT_APP_imageCloudfrontDomain}/${thumbnailName}`}
						alt={title}
						loading="lazy"
					/>
					<Timestamp>{convertSecondsToMinutes(duration)}</Timestamp>
				</ThumbnailImageContainer>
				<MetadataContainer>
					<Avatar>{initial}</Avatar>
					<InfoCol>
						<Title title={title}>{title}</Title>
						<ChannelName>{channel}</ChannelName>
						<MetaRow>
							<span>{date}</span>
							{category && <CategoryBadge>{category}</CategoryBadge>}
						</MetaRow>
					</InfoCol>
					{!isWeChat && (
						<ShareBtn onClick={handleShare} title="Share to WeChat / Copy Link">
							{copied ? "✓ Copied" : "↗ Share"}
						</ShareBtn>
					)}
				</MetadataContainer>
			</WrapperLink>
		</Card>
	);
}

const Card = styled.div`
	background-color: var(--bg-surface);
	border: 1px solid var(--border-color);
	border-radius: 12px;
	overflow: hidden;
	box-shadow: var(--card-shadow);
	transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;

	&:hover {
		transform: translateY(-4px);
		box-shadow: var(--card-shadow-hover);
		border-color: var(--accent);
	}
`;

const WrapperLink = styled(Link)`
	display: block;
	color: var(--text-primary);
	text-decoration: none;

	&:hover {
		color: var(--text-primary);
		text-decoration: none;
	}
`;

const ThumbnailImageContainer = styled.div`
	position: relative;
	background-color: #000;
	width: 100%;
	aspect-ratio: 16 / 9;
	overflow: hidden;

	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 0.3s ease;
	}

	${Card}:hover & img {
		transform: scale(1.03);
	}
`;

const MetadataContainer = styled.div`
	display: flex;
	align-items: flex-start;
	gap: 0.65rem;
	padding: 0.85rem 0.9rem;
`;

const Avatar = styled.div`
	width: 34px;
	height: 34px;
	border-radius: 50%;
	background: var(--accent);
	color: #fff;
	font-weight: 700;
	font-size: 0.9rem;
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	margin-top: 2px;
`;

const InfoCol = styled.div`
	flex: 1;
	min-width: 0;
`;

const Title = styled.div`
	font-weight: 600;
	font-size: 0.95rem;
	line-height: 1.3;
	color: var(--text-primary);
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
	margin-bottom: 0.2rem;
`;

const ChannelName = styled.div`
	font-size: 0.8rem;
	font-weight: 500;
	color: var(--text-secondary);
	margin-bottom: 0.15rem;
`;

const MetaRow = styled.div`
	display: flex;
	align-items: center;
	gap: 0.45rem;
	color: var(--text-muted);
	font-size: 0.78rem;
`;

const CategoryBadge = styled.span`
	background: var(--bg-elevated);
	color: var(--text-secondary);
	border: 1px solid var(--border-color);
	padding: 1px 6px;
	border-radius: 6px;
	font-size: 0.72rem;
`;

const ShareBtn = styled.button`
	background: var(--bg-elevated);
	color: var(--text-primary);
	border: 1px solid var(--border-color);
	border-radius: 999px;
	padding: 4px 10px;
	font-size: 0.75rem;
	font-weight: 600;
	cursor: pointer;
	flex-shrink: 0;
	transition: border-color 0.15s ease;

	&:hover {
		border-color: var(--accent);
	}
`;

const Timestamp = styled.div`
	position: absolute;
	right: 8px;
	bottom: 8px;
	padding: 2px 7px;
	border-radius: 6px;
	background: rgba(0, 0, 0, 0.78);
	backdrop-filter: blur(4px);
	font-size: 0.75rem;
	font-weight: 600;
	color: #fff;
`;
