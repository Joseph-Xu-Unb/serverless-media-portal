import React, { useEffect, useState } from "react";
import styled from "styled-components";
import { authGet, authPost } from "../lib/auth-fetch";

export default function PlaylistSheet({ videoHash, onClose }) {
	const [playlists, setPlaylists] = useState(null);
	const [creating, setCreating] = useState(false);
	const [newName, setNewName] = useState("");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	const load = async () => {
		const res = await authGet("http://localhost:3001/dev/listPlaylists");
		if (res && res.success) {
			setPlaylists(res.playlists || []);
		} else {
			setPlaylists([]);
			setError("无法加载播放列表");
		}
	};

	useEffect(() => {
		load();
	}, []);

	const toggle = async playlist => {
		const has = (playlist.VideoHashes || []).includes(videoHash);
		const nextIncluded = !has;

		setPlaylists(current => current.map(p => (p.PlaylistId === playlist.PlaylistId
			? {
				...p,
				VideoHashes: nextIncluded
					? [videoHash, ...(p.VideoHashes || [])]
					: (p.VideoHashes || []).filter(x => x !== videoHash),
				VideoCount: Math.max(0, (p.VideoCount || 0) + (nextIncluded ? 1 : -1))
			}
			: p)));

		const res = await authPost("http://localhost:3001/dev/togglePlaylistVideo", {
			PlaylistId: playlist.PlaylistId,
			VideoHash: videoHash,
			Included: nextIncluded
		});
		if (!res || !res.success) {
			setError((res && res.message) || "保存失败");
			await load();
		}
	};

	const create = async e => {
		e.preventDefault();
		if (!newName.trim() || busy) return;
		setBusy(true);
		setError("");
		const res = await authPost("http://localhost:3001/dev/createPlaylist", {
			Name: newName.trim(),
			VideoHash: videoHash
		});
		setBusy(false);
		if (res && res.success) {
			setNewName("");
			setCreating(false);
			await load();
		} else {
			setError((res && res.message) || "创建失败");
		}
	};

	return (
		<Backdrop onClick={onClose}>
			<Panel onClick={e => e.stopPropagation()}>
				<Header>
					<strong>保存到播放列表</strong>
					<button type="button" onClick={onClose} aria-label="关闭">✕</button>
				</Header>

				<List>
					{playlists === null && <Hint>加载中…</Hint>}
					{playlists && playlists.length === 0 && !creating && (
						<Hint>还没有播放列表，点击下方新建一个吧。</Hint>
					)}
					{(playlists || []).map(pl => {
						const checked = (pl.VideoHashes || []).includes(videoHash);
						return (
							<Row key={pl.PlaylistId} onClick={() => toggle(pl)}>
								<input
									type="checkbox"
									checked={checked}
									onChange={() => {}}
									aria-label={pl.Name}
								/>
								<RowInfo>
									<span className="name">{pl.Name}</span>
									<span className="count">{pl.VideoCount || 0} 个视频</span>
								</RowInfo>
							</Row>
						);
					})}
				</List>

				{error && <ErrorMsg role="alert">{error}</ErrorMsg>}

				{creating ? (
					<CreateForm onSubmit={create}>
						<input
							type="text"
							maxLength="60"
							placeholder="输入播放列表名称…"
							value={newName}
							onChange={e => setNewName(e.target.value)}
							autoFocus
						/>
						<button type="submit" disabled={busy || !newName.trim()}>创建并保存</button>
					</CreateForm>
				) : (
					<FooterBtn type="button" onClick={() => setCreating(true)}>
						＋ 新建播放列表
					</FooterBtn>
				)}
			</Panel>
		</Backdrop>
	);
}

const Backdrop = styled.div`
	position: fixed;
	inset: 0;
	z-index: 2500;
	background: rgba(0, 0, 0, 0.48);
	display: flex;
	align-items: flex-end;
	justify-content: center;
`;

const Panel = styled.div`
	width: 100%;
	max-width: 520px;
	max-height: 75vh;
	display: flex;
	flex-direction: column;
	background: var(--bg-surface, #ffffff);
	color: var(--text-primary, #0f0f0f);
	border-radius: 16px 16px 0 0;
	padding-bottom: env(safe-area-inset-bottom, 0px);

	&& button { color: var(--text-primary, #0f0f0f); }
`;

const Header = styled.div`
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 14px 18px;
	border-bottom: 1px solid var(--border-color, #e5e5e5);
	font-size: 16px;

	button {
		border: 0;
		background: transparent;
		font-size: 18px;
		cursor: pointer;
	}
`;

const List = styled.div`
	overflow-y: auto;
	padding: 8px 0;
	min-height: 90px;
`;

const Row = styled.div`
	display: flex;
	align-items: center;
	gap: 12px;
	padding: 11px 18px;
	cursor: pointer;

	&:hover {
		background: var(--bg-elevated, #f2f2f2);
	}

	input[type="checkbox"] {
		width: 18px;
		height: 18px;
		accent-color: #ff0000;
		cursor: pointer;
	}
`;

const RowInfo = styled.div`
	display: flex;
	flex-direction: column;
	min-width: 0;

	.name {
		font-size: 15px;
		font-weight: 500;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.count {
		font-size: 12px;
		color: var(--text-secondary, #606060);
	}
`;

const Hint = styled.p`
	margin: 18px;
	text-align: center;
	font-size: 14px;
	color: var(--text-secondary, #606060);
`;

const ErrorMsg = styled.p`
	margin: 4px 18px 8px;
	font-size: 13px;
	color: #dc3545;
`;

const FooterBtn = styled.button`
	border: 0;
	border-top: 1px solid var(--border-color, #e5e5e5);
	background: transparent;
	padding: 14px 18px;
	font-size: 15px;
	font-weight: 600;
	color: #065fd4 !important;
	text-align: left;
	cursor: pointer;
`;

const CreateForm = styled.form`
	display: flex;
	gap: 8px;
	padding: 12px 16px;
	border-top: 1px solid var(--border-color, #e5e5e5);

	input {
		flex: 1;
		min-width: 0;
		padding: 8px 12px;
		border: 1px solid var(--border-color, #ddd);
		border-radius: 8px;
		background: var(--bg-elevated, #f2f2f2);
		color: var(--text-primary, #0f0f0f);
		font-size: 15px;
	}

	button {
		border: 0;
		border-radius: 999px;
		padding: 0 16px;
		background: #0f0f0f;
		color: #ffffff !important;
		font-size: 14px;
		font-weight: 600;
		cursor: pointer;

		&:disabled {
			opacity: 0.45;
		}
	}
`;
