import React, { useState } from "react";
import styled, { keyframes } from "styled-components";
import { getShareUrl } from "../lib/share-video";

export default function WeChatShareOverlay({ video, onClose }) {
	const [copied, setCopied] = useState(false);

	if (!video) return null;

	const shareUrl = getShareUrl(video.VideoHash);

	const copyCardLink = async e => {
		e.stopPropagation();
		try {
			await navigator.clipboard.writeText(shareUrl);
			setCopied(true);
		} catch {
			window.prompt("复制带封面的分享链接：", shareUrl);
		}
	};

	return (
		<Overlay onClick={onClose} role="dialog" aria-label="微信转发指引">
			<ArrowBox>
				<svg width="76" height="76" viewBox="0 0 80 80" fill="none" aria-hidden="true">
					<path
						d="M16 66 C 42 58, 56 38, 62 12"
						stroke="#ffffff"
						strokeWidth="3.5"
						strokeLinecap="round"
						strokeDasharray="6 6"
					/>
					<path
						d="M50 20 L62 10 L70 24"
						stroke="#ffffff"
						strokeWidth="3.5"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</svg>
			</ArrowBox>

			<GuideContent onClick={e => e.stopPropagation()}>
				<GuideTitle>点击右上角「···」转发给微信好友</GuideTitle>
				<GuideSub>请直接点右上角「···」选择「转发给朋友」或「分享到朋友圈」（在聊天框直接粘贴网址只会显示纯文本）</GuideSub>

				<CardPreview>
					<CardText>
						<strong>{video.Title || "精彩视频"}</strong>
						<span>{video.Description || "点击观看视频"}</span>
					</CardText>
					{video.CoverUrl && <img src={video.CoverUrl} alt="" />}
				</CardPreview>

				<BtnRow>
					<CopyBtn type="button" onClick={copyCardLink}>
						{copied ? "✓ 已复制链接" : "复制视频链接（用于浏览器/其他App）"}
					</CopyBtn>
					<CloseBtn type="button" onClick={onClose}>我知道了</CloseBtn>
				</BtnRow>
			</GuideContent>
		</Overlay>
	);
}

const bounce = keyframes`
	0%, 100% { transform: translate(0, 0); }
	50% { transform: translate(4px, -6px); }
`;

const Overlay = styled.div`
	position: fixed;
	inset: 0;
	z-index: 3000;
	background: rgba(0, 0, 0, 0.84);
	color: #fff;
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: calc(16px + env(safe-area-inset-top, 0px)) 20px 24px;
`;

const ArrowBox = styled.div`
	align-self: flex-end;
	margin-right: 10px;
	animation: ${bounce} 1.2s ease-in-out infinite;
`;

const GuideContent = styled.div`
	width: 100%;
	max-width: 360px;
	margin-top: 18px;
	text-align: center;
`;

const GuideTitle = styled.div`
	font-size: 19px;
	font-weight: 700;
	margin-bottom: 8px;
`;

const GuideSub = styled.div`
	font-size: 13px;
	color: rgba(255, 255, 255, 0.78);
	margin-bottom: 20px;
	line-height: 1.5;
`;

const CardPreview = styled.div`
	background: #ffffff;
	color: #0f0f0f;
	border-radius: 10px;
	padding: 12px;
	display: flex;
	align-items: center;
	gap: 10px;
	text-align: left;
	margin-bottom: 20px;

	img {
		flex-shrink: 0;
		width: 56px;
		height: 56px;
		border-radius: 6px;
		object-fit: cover;
	}
`;

const CardText = styled.div`
	flex: 1;
	min-width: 0;

	strong {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		font-size: 14px;
		line-height: 1.3;
		margin-bottom: 4px;
	}

	span {
		display: block;
		font-size: 12px;
		color: #606060;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
`;

const BtnRow = styled.div`
	display: flex;
	flex-direction: column;
	gap: 10px;
`;

const CopyBtn = styled.button`
	border: 0;
	border-radius: 999px;
	padding: 11px 18px;
	background: #07c160 !important;
	color: #ffffff !important;
	font-size: 14px;
	font-weight: 600;
	cursor: pointer;
`;

const CloseBtn = styled.button`
	border: 1px solid rgba(255, 255, 255, 0.35) !important;
	border-radius: 999px;
	padding: 10px 18px;
	background: transparent !important;
	color: #ffffff !important;
	font-size: 14px;
	font-weight: 500;
	cursor: pointer;
`;
