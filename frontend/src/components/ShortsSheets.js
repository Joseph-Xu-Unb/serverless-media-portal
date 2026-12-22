import React, { useEffect, useState } from "react";
import styled from "styled-components";
import { authGet, authPost } from "../lib/auth-fetch";
import getPeriodElapsedSince from "../lib/get-period-elapsed-since";

function Sheet({ title, onClose, children }) {
	return (
		<Backdrop onClick={onClose}>
			<Panel onClick={e => e.stopPropagation()}>
				<Header>
					<strong>{title}</strong>
					<button type="button" onClick={onClose} aria-label="Close">✕</button>
				</Header>
				{children}
			</Panel>
		</Backdrop>
	);
}

export function CommentSheet({ videoHash, isAdmin, onCount, onClose }) {
	const [comments, setComments] = useState(null);
	const [text, setText] = useState("");
	const [isSending, setIsSending] = useState(false);
	const [error, setError] = useState("");

	const load = async () => {
		const res = await authGet(`http://localhost:3001/dev/getCommentsForVideo?videoHash=${videoHash}`);
		if (res && res.success) {
			const list = [...(res.comments || [])].sort((a, b) => (a.CreatedOn < b.CreatedOn ? 1 : -1));
			setComments(list);
			onCount(list.length);
		} else {
			setComments([]);
			setError("Couldn't load comments.");
		}
	};

	useEffect(() => {
		load();
	}, []);

	const send = async e => {
		e.preventDefault();
		if (!text.trim()) {
			return;
		}

		setIsSending(true);
		setError("");
		const res = await authPost("http://localhost:3001/dev/addCommentToVideo", {
			formData: { VideoHash: videoHash, CommentText: text.trim() }
		});

		if (res && res.success) {
			setText("");
			await load();
		} else {
			setError("Couldn't post your comment.");
		}
		setIsSending(false);
	};

	const remove = async commentHash => {
		if (!window.confirm("Delete this comment?")) {
			return;
		}
		const res = await authGet(`http://localhost:3001/dev/deleteCommentFromVideo?videoHash=${videoHash}&commentHash=${commentHash}`);
		if (res && res.success) {
			await load();
		} else {
			setError("Couldn't delete the comment.");
		}
	};

	return (
		<Sheet title={comments ? `${comments.length} comments` : "Comments"} onClose={onClose}>
			<List>
				{comments && comments.length === 0 && !error && <Empty>Be the first to comment.</Empty>}
				{(comments || []).map(c => (
					<Row key={c.CommentHash}>
						<Face>{(c.UserDisplayName || "?").charAt(0).toUpperCase()}</Face>
						<div>
							<Name>{c.UserDisplayName} · {getPeriodElapsedSince(c.CreatedOn)}</Name>
							<div>{c.CommentText}</div>
							{(c.IsMine || isAdmin) && (
								<Delete type="button" onClick={() => remove(c.CommentHash)}>Delete</Delete>
							)}
						</div>
					</Row>
				))}
			</List>
			{error && <Empty role="alert">{error}</Empty>}
			<Form onSubmit={send}>
				<input value={text} onChange={e => setText(e.target.value)} placeholder="Add a comment…" maxLength="500" />
				<button type="submit" disabled={isSending || !text.trim()}>Post</button>
			</Form>
		</Sheet>
	);
}

const OPTIONS = [
	{ value: "public", label: "🌍 Public", help: "Anyone can watch, and visitors see it in the feed. Members' videos need approval first." },
	{ value: "shareable", label: "🔗 Shareable", help: "Anyone with the link can watch" },
	{ value: "private", label: "🔒 Private", help: "Only you, admins and people you have been grouped with" }
];

export function VisibilitySheet({ video, onChanged, onClose }) {
	const [error, setError] = useState("");

	const choose = async value => {
		const res = await authPost("http://localhost:3001/dev/setVisibility", {
			VideoHash: video.VideoHash,
			Visibility: value
		});

		if (res && res.success) {
			onChanged(value, res.PendingApproval);
			onClose();
		} else {
			setError("Couldn't save. Please try again.");
		}
	};

	return (
		<Sheet title="Who can watch?" onClose={onClose}>
			{OPTIONS.map(option => (
				<Option key={option.value} type="button" onClick={() => choose(option.value)}>
					<strong>{option.label}{video.Visibility === option.value ? " ✓" : ""}</strong>
					<small>{option.help}</small>
				</Option>
			))}
			{error && <Empty role="alert">{error}</Empty>}
		</Sheet>
	);
}

const Backdrop = styled.div`
	position: absolute;
	top: 0;
	right: 0;
	bottom: 0;
	left: 0;
	z-index: 3;
	display: flex;
	align-items: flex-end;
	justify-content: center;
	background: rgba(0, 0, 0, 0.35);
`;

const Panel = styled.div`
	width: 100%;
	max-width: 560px;
	max-height: 70%;
	display: flex;
	flex-direction: column;
	border-radius: 18px 18px 0 0;
	background: #fff;
	color: #1f1f2e;

	&& button { color: #1f1f2e; }
`;

const Header = styled.div`
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 14px 16px;
	border-bottom: 1px solid #eee;
`;

const List = styled.div`
	overflow-y: auto;
	padding: 8px 16px;
	min-height: 120px;
`;

const Row = styled.div`
	display: flex;
	gap: 10px;
	padding: 8px 0;
	font-size: 0.92rem;
	word-break: break-word;
`;

const Face = styled.div`
	flex-shrink: 0;
	width: 34px;
	height: 34px;
	border-radius: 50%;
	background: linear-gradient(135deg, #7b2ff7, #f0567a);
	color: #fff;
	display: flex;
	align-items: center;
	justify-content: center;
	font-weight: 700;
`;

const Name = styled.div`
	color: #8c8fa4;
	font-size: 0.8rem;
`;

const Delete = styled.button`
	padding: 0;
	font-size: 0.75rem;
	text-decoration: underline;
`;

const Empty = styled.p`
	margin: 12px 16px;
	color: #8c8fa4;
	text-align: center;
`;

const Form = styled.form`
	display: flex;
	gap: 8px;
	padding: 10px 12px 16px;
	border-top: 1px solid #eee;

	input {
		flex: 1;
		min-width: 0;
		padding: 10px 14px;
		border: 1px solid #ddd;
		border-radius: 999px;
		font-size: 16px;
	}

	button { font-weight: 700; }
`;

const Option = styled.button`
	display: block;
	width: 100%;
	padding: 14px 18px;
	text-align: left;
	border-bottom: 1px solid #f0f0f0 !important;

	small { display: block; color: #8c8fa4; }
`;
