import React, { useState } from "react";
import styled from "styled-components";
import { authGet, authPost } from "../lib/auth-fetch";

const OPTIONS = [
	["private", "Private"],
	["shareable", "Anyone with the link"],
	["public", "Public"]
];

// For a video's owner: caption, cover, who can watch, delete
export default function ManageVideoSheet({ video, onClose, onChanged }) {
	const [caption, setCaption] = useState(video.Description || "");
	const [isBusy, setIsBusy] = useState(false);
	const [error, setError] = useState("");

	const run = async request => {
		setIsBusy(true);
		setError("");
		const res = await request();
		setIsBusy(false);

		if (res && res.success) {
			await onChanged();
		} else {
			setError((res && res.message) || "That didn't work. Please try again.");
		}
	};

	// A title that was made from the caption follows it; one typed separately is left alone
	const isTitleFromCaption = (video.Description || "").slice(0, 50).trim() === video.Title;

	const saveCaption = () => run(() => authPost("http://localhost:3001/dev/editVideo", {
		video: {
			VideoHash: video.VideoHash,
			Title: (isTitleFromCaption && caption.trim().slice(0, 50).trim()) || video.Title,
			Description: caption.trim(),
			VideoDate: video.VideoDate,
			// Only admins can change these, and they are kept as they are
			ViewCount: video.ViewCount,
			Tags: video.Tags
		}
	}));

	const remove = () => {
		if (window.confirm("Delete this video for good?")) {
			run(() => authGet(`http://localhost:3001/dev/deleteVideo?videoHash=${video.VideoHash}`)).then(onClose);
		}
	};

	return (
		<Backdrop onClick={onClose}>
			<Panel onClick={e => e.stopPropagation()}>
				<div className="d-flex justify-content-between mb-2">
					<strong>{video.Title}</strong>
					<button type="button" className="close" onClick={onClose} aria-label="Close">✕</button>
				</div>

				<textarea className="form-control mb-1" rows="2" maxLength="500" value={caption}
					onChange={e => setCaption(e.target.value)} placeholder="Caption" />
				<button type="button" className="btn btn-sm btn-outline-primary mb-3" disabled={isBusy} onClick={saveCaption}>Save caption</button>

				<div className="mb-3">
					{OPTIONS.map(([value, label]) => (
						<button key={value} type="button" disabled={isBusy}
							className={`btn btn-sm mr-1 ${video.Visibility === value ? "btn-primary" : "btn-outline-secondary"}`}
							onClick={() => run(() => authPost("http://localhost:3001/dev/setVisibility", { VideoHash: video.VideoHash, Visibility: value }))}>
							{label}
						</button>
					))}
				</div>

				{(video.CoverOptions || []).length > 0 && (
					<div className="d-flex mb-3">
						{video.CoverOptions.map(cover => (
							<button key={cover.index} type="button" disabled={isBusy} className="p-0 mr-2 bg-transparent"
								style={{ border: cover.selected ? "3px solid #7b2ff7" : "3px solid transparent" }}
								onClick={() => run(() => authPost("http://localhost:3001/dev/setCover", { VideoHash: video.VideoHash, Index: cover.index }))}>
								<img src={cover.url} alt={`Cover ${cover.index + 1}`} style={{ width: 70, height: 124, objectFit: "cover" }} />
							</button>
						))}
					</div>
				)}

				{error && <p className="text-danger" role="alert">{error}</p>}
				<button type="button" className="btn btn-sm btn-outline-danger" disabled={isBusy} onClick={remove}>Delete video</button>
			</Panel>
		</Backdrop>
	);
}

const Backdrop = styled.div`
	position: fixed;
	top: 0;
	right: 0;
	bottom: 0;
	left: 0;
	z-index: 10;
	display: flex;
	align-items: flex-end;
	justify-content: center;
	background: rgba(0, 0, 0, 0.45);
`;

const Panel = styled.div`
	width: 100%;
	max-width: 560px;
	max-height: 85%;
	overflow-y: auto;
	padding: 16px;
	border-radius: 18px 18px 0 0;
	background: #fff;
	color: #1f1f2e;
`;
