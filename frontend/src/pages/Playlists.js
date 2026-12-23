import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import styled from "styled-components";
import SpinnerCentered from "../components/SpinnerCentered";
import { authGet, authPost } from "../lib/auth-fetch";

const PageWrapper = styled.div`
	padding: 12px 14px 32px;
`;

const TopRow = styled.div`
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
	margin-bottom: 14px;
`;

const Title = styled.h1`
	font-size: 20px;
	font-weight: 700;
	margin: 0;
	color: var(--text-primary);
`;

const PrimaryBtn = styled.button`
	border: 0;
	border-radius: 999px;
	padding: 7px 14px;
	background: var(--chip-active-bg);
	color: var(--chip-active-text);
	font-size: 13px;
	font-weight: 600;
	cursor: pointer;
`;

const CreateForm = styled.form`
	display: flex;
	gap: 8px;
	margin-bottom: 16px;

	input {
		flex: 1;
		min-width: 0;
		padding: 8px 12px;
		border-radius: 8px;
		border: 1px solid var(--border-color);
		background: var(--bg-elevated);
		color: var(--text-primary);
		font-size: 14px;
	}
`;

const Grid = styled.div`
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 12px;

	@media (min-width: 640px) {
		grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
	}
`;

const PlaylistCard = styled.div`
	border-radius: 12px;
	overflow: hidden;
	background: var(--bg-elevated);
	cursor: pointer;
`;

const CoverBox = styled.div`
	position: relative;
	aspect-ratio: 16 / 10;
	background: #1c1c1c;
	display: flex;
	align-items: center;
	justify-content: center;
	color: #aaa;
	font-size: 28px;

	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
`;

const CountBadge = styled.span`
	position: absolute;
	right: 8px;
	bottom: 8px;
	background: rgba(0, 0, 0, 0.78);
	color: #fff;
	font-size: 11px;
	font-weight: 600;
	padding: 2px 7px;
	border-radius: 4px;
`;

const CardMeta = styled.div`
	padding: 10px;
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 6px;

	strong {
		font-size: 14px;
		color: var(--text-primary);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
`;

const DangerLink = styled.button`
	border: 0;
	background: transparent;
	color: #dc3545;
	font-size: 12px;
	font-weight: 600;
	cursor: pointer;
	flex-shrink: 0;
`;

const VideoRow = styled.div`
	display: flex;
	align-items: center;
	gap: 12px;
	padding: 10px 0;
	border-bottom: 1px solid var(--border-color);
`;

const VideoThumb = styled(Link)`
	flex-shrink: 0;
	width: 72px;
	height: 108px;
	border-radius: 8px;
	overflow: hidden;
	background: #141414;

	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
`;

const VideoInfo = styled.div`
	flex: 1;
	min-width: 0;

	a {
		display: block;
		font-size: 15px;
		font-weight: 600;
		color: var(--text-primary);
		text-decoration: none;
		margin-bottom: 4px;
	}

	.meta {
		font-size: 12px;
		color: var(--text-secondary);
	}
`;

const Empty = styled.div`
	text-align: center;
	padding: 48px 20px;
	color: var(--text-secondary);
	font-size: 14px;
`;

export default function Playlists() {
	const [playlists, setPlaylists] = useState(null);
	const [selectedId, setSelectedId] = useState(null);
	const [showCreate, setShowCreate] = useState(false);
	const [name, setName] = useState("");
	const [error, setError] = useState("");

	const load = async () => {
		const res = await authGet("http://localhost:3001/dev/listPlaylists");
		if (res && res.success) {
			setPlaylists(res.playlists || []);
		} else {
			setPlaylists([]);
		}
	};

	useEffect(() => {
		load();
	}, []);

	const create = async e => {
		e.preventDefault();
		if (!name.trim()) return;
		setError("");
		const res = await authPost("http://localhost:3001/dev/createPlaylist", { Name: name.trim() });
		if (res && res.success) {
			setName("");
			setShowCreate(false);
			await load();
		} else {
			setError((res && res.message) || "创建失败");
		}
	};

	const deletePlaylist = async (e, pl) => {
		e.stopPropagation();
		if (!window.confirm(`确定删除播放列表“${pl.Name}”吗？`)) return;
		const res = await authPost("http://localhost:3001/dev/deletePlaylist", { PlaylistId: pl.PlaylistId });
		if (res && res.success) {
			if (selectedId === pl.PlaylistId) setSelectedId(null);
			await load();
		}
	};

	const removeVideo = async (plId, videoHash) => {
		const res = await authPost("http://localhost:3001/dev/togglePlaylistVideo", {
			PlaylistId: plId,
			VideoHash: videoHash,
			Included: false
		});
		if (res && res.success) {
			await load();
		}
	};

	if (playlists === null) {
		return <SpinnerCentered />;
	}

	const active = selectedId && playlists.find(p => p.PlaylistId === selectedId);

	if (active) {
		return (
			<PageWrapper>
				<TopRow>
					<div style={{ display: "flex", alignItems: "center", gap: 10 }}>
						<PrimaryBtn type="button" onClick={() => setSelectedId(null)}>← 返回</PrimaryBtn>
						<Title>{active.Name}</Title>
					</div>
					{active.Videos && active.Videos.length > 0 && (
						<Link
							to={`/v/${active.Videos[0].VideoHash}`}
							style={{
								padding: "7px 14px",
								borderRadius: 999,
								background: "#ff0000",
								color: "#fff",
								fontSize: 13,
								fontWeight: 600,
								textDecoration: "none"
							}}
						>
							▶ 播放
						</Link>
					)}
				</TopRow>

				{(!active.Videos || active.Videos.length === 0) ? (
					<Empty>这个播放列表里还没有视频。在首页或 Shorts 播放页点击 ⋮ 即可添加喜欢的视频。</Empty>
				) : (
					active.Videos.map(video => (
						<VideoRow key={video.VideoHash}>
							<VideoThumb to={`/v/${video.VideoHash}`}>
								{video.CoverUrl && <img src={video.CoverUrl} alt={video.Title} />}
							</VideoThumb>
							<VideoInfo>
								<Link to={`/v/${video.VideoHash}`}>{video.Title || "无标题视频"}</Link>
								<div className="meta">
									@{video.OwnerName || "未知作者"} · {video.VideoDate}
								</div>
							</VideoInfo>
							<DangerLink type="button" onClick={() => removeVideo(active.PlaylistId, video.VideoHash)}>
								移出
							</DangerLink>
						</VideoRow>
					))
				)}
			</PageWrapper>
		);
	}

	return (
		<PageWrapper>
			<TopRow>
				<Title>我的播放列表</Title>
				<PrimaryBtn type="button" onClick={() => setShowCreate(s => !s)}>
					{showCreate ? "取消" : "＋ 新建播放列表"}
				</PrimaryBtn>
			</TopRow>

			{showCreate && (
				<CreateForm onSubmit={create}>
					<input
						type="text"
						maxLength="60"
						placeholder="播放列表名称（如：收藏、音乐、家庭记录）"
						value={name}
						onChange={e => setName(e.target.value)}
						autoFocus
					/>
					<PrimaryBtn type="submit">创建</PrimaryBtn>
				</CreateForm>
			)}
			{error && <p className="text-danger">{error}</p>}

			{playlists.length === 0 ? (
				<Empty>还没有播放列表。点击右上角“新建播放列表”，或在任意视频菜单中“保存到播放列表”。</Empty>
			) : (
				<Grid>
					{playlists.map(pl => (
						<PlaylistCard key={pl.PlaylistId} onClick={() => setSelectedId(pl.PlaylistId)}>
							<CoverBox>
								{pl.CoverUrl ? <img src={pl.CoverUrl} alt={pl.Name} /> : "🎵"}
								<CountBadge>{pl.VideoCount || 0} 个视频</CountBadge>
							</CoverBox>
							<CardMeta>
								<strong>{pl.Name}</strong>
								<DangerLink type="button" onClick={e => deletePlaylist(e, pl)}>删除</DangerLink>
							</CardMeta>
						</PlaylistCard>
					))}
				</Grid>
			)}
		</PageWrapper>
	);
}
