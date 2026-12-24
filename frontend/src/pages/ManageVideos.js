import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import styled from "styled-components";
import SpinnerCentered from "../components/SpinnerCentered";
import { authGet, authPost } from "../lib/auth-fetch";
import getMe from "../lib/get-me";

const PageWrapper = styled.div`
	padding: 12px 14px 36px;
`;

const HeaderCard = styled.div`
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	padding: 14px 16px;
	border-radius: 12px;
	background: var(--bg-elevated);
	margin-bottom: 14px;
`;

const RoleBadge = styled.span`
	display: inline-block;
	padding: 3px 10px;
	border-radius: 999px;
	font-size: 12px;
	font-weight: 700;
	background: ${props => (props.admin ? "#ff0000" : "#606060")};
	color: #fff;
	margin-left: 8px;
	vertical-align: middle;
`;

const RoleSub = styled.div`
	font-size: 12px;
	color: var(--text-secondary);
	margin-top: 4px;
`;

const ActionLinks = styled.div`
	display: flex;
	flex-wrap: wrap;
	gap: 8px;

	a {
		padding: 6px 12px;
		border-radius: 999px;
		font-size: 13px;
		font-weight: 600;
		text-decoration: none;
		background: var(--bg-surface);
		color: var(--text-primary);
		border: 1px solid var(--border-color);
	}

	a.primary {
		background: var(--chip-active-bg);
		color: var(--chip-active-text);
		border-color: transparent;
	}
`;

const Controls = styled.div`
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
	margin-bottom: 14px;
`;

const TabRow = styled.div`
	display: flex;
	gap: 8px;
`;

const TabBtn = styled.button`
	border: 0;
	border-radius: 8px;
	padding: 6px 12px;
	font-size: 13px;
	font-weight: 600;
	cursor: pointer;
	background: ${props => (props.active ? "var(--chip-active-bg)" : "var(--bg-elevated)")};
	color: ${props => (props.active ? "var(--chip-active-text)" : "var(--text-primary)")};
`;

const SearchInput = styled.input`
	flex: 1;
	min-width: 180px;
	max-width: 320px;
	padding: 7px 12px;
	border-radius: 999px;
	border: 1px solid var(--border-color);
	background: var(--bg-elevated);
	color: var(--text-primary);
	font-size: 14px;
	outline: none;
`;

const VideoItem = styled.div`
	display: flex;
	gap: 12px;
	padding: 12px 0;
	border-bottom: 1px solid var(--border-color);
`;

const Thumb = styled(Link)`
	flex-shrink: 0;
	width: 76px;
	height: 112px;
	border-radius: 8px;
	overflow: hidden;
	background: #141414;
	display: flex;
	align-items: center;
	justify-content: center;
	color: #999;
	font-size: 12px;
	text-decoration: none;

	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
`;

const Info = styled.div`
	flex: 1;
	min-width: 0;
`;

const VideoTitle = styled(Link)`
	display: block;
	font-size: 15px;
	font-weight: 600;
	color: var(--text-primary);
	text-decoration: none;
	margin-bottom: 4px;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
`;

const MetaLine = styled.div`
	font-size: 12px;
	color: var(--text-secondary);
	margin-bottom: 6px;
`;

const Pill = styled.span`
	display: inline-block;
	padding: 2px 7px;
	border-radius: 4px;
	font-size: 11px;
	font-weight: 600;
	margin-right: 6px;
	background: ${props => props.bg || "var(--bg-elevated)"};
	color: ${props => props.color || "var(--text-primary)"};
`;

const BtnRow = styled.div`
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
	margin-top: 8px;
`;

const SmallBtn = styled.button`
	border: 1px solid var(--border-color);
	border-radius: 6px;
	padding: 4px 10px;
	font-size: 12px;
	font-weight: 600;
	background: var(--bg-surface);
	color: ${props => (props.danger ? "#dc3545" : "var(--text-primary)")};
	cursor: pointer;

	&:hover {
		background: var(--bg-elevated);
	}
`;

const ModalBackdrop = styled.div`
	position: fixed;
	inset: 0;
	z-index: 2500;
	background: rgba(0, 0, 0, 0.5);
	display: flex;
	align-items: flex-end;
	justify-content: center;
`;

const ModalPanel = styled.div`
	width: 100%;
	max-width: 560px;
	max-height: 86vh;
	overflow-y: auto;
	background: var(--bg-surface);
	color: var(--text-primary);
	border-radius: 16px 16px 0 0;
	padding: 16px 18px calc(20px + env(safe-area-inset-bottom, 0px));
`;

const Field = styled.div`
	margin-bottom: 12px;

	label {
		display: block;
		font-size: 13px;
		font-weight: 600;
		margin-bottom: 4px;
	}

	input[type="text"],
	input[type="date"],
	textarea,
	select {
		width: 100%;
		padding: 8px 10px;
		border-radius: 8px;
		border: 1px solid var(--border-color);
		background: var(--bg-elevated);
		color: var(--text-primary);
		font-size: 14px;
	}
`;

export default function ManageVideos() {
	const [me, setMe] = useState(undefined);
	const [videos, setVideos] = useState([]);
	const [allTags, setAllTags] = useState([]);
	const [isLoading, setIsLoading] = useState(true);
	const [tab, setTab] = useState("all");
	const [query, setQuery] = useState("");
	const [editing, setEditing] = useState(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	const load = async currentMe => {
		setIsLoading(true);
		const res = await authGet("http://localhost:3001/dev/listManageableVideos");
		if (res && res.success) {
			setVideos(res.videos || []);
		}
		if (currentMe && currentMe.IsAdmin) {
			const tagRes = await authGet("http://localhost:3001/dev/listAllTags");
			if (tagRes && tagRes.tags) {
				setAllTags(tagRes.tags);
			}
		}
		setIsLoading(false);
	};

	useEffect(() => {
		getMe().then(user => {
			setMe(user);
			load(user);
		});
	}, []);

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		return videos.filter(v => {
			if (me && me.IsAdmin && tab === "mine" && !v.IsMine) return false;
			if (me && me.IsAdmin && tab === "pending" && v.ReviewStatus !== "pending") return false;
			if (!q) return true;
			return (v.Title || "").toLowerCase().includes(q)
				|| (v.Description || "").toLowerCase().includes(q)
				|| (v.OwnerName || "").toLowerCase().includes(q);
		});
	}, [videos, tab, query, me]);

	const openEdit = video => {
		setError("");
		setEditing({
			...video,
			Title: video.Title || "",
			Description: video.Description || "",
			VideoDate: video.VideoDate || "",
			Visibility: video.Visibility || "private",
			Tags: Array.isArray(video.Tags) ? [...video.Tags] : []
		});
	};

	const saveEdit = async e => {
		e.preventDefault();
		if (!editing) return;
		setBusy(true);
		setError("");

		const editRes = await authPost("http://localhost:3001/dev/editVideo", {
			video: {
				VideoHash: editing.VideoHash,
				Title: editing.Title.trim() || "Untitled",
				Description: editing.Description.trim(),
				VideoDate: editing.VideoDate,
				ViewCount: editing.ViewCount,
				Tags: editing.Tags
			}
		});

		if (!editRes || !editRes.success) {
			setBusy(false);
			setError((editRes && editRes.message) || "保存失败");
			return;
		}

		const original = videos.find(x => x.VideoHash === editing.VideoHash);
		if (original && original.Visibility !== editing.Visibility) {
			await authPost("http://localhost:3001/dev/setVisibility", {
				VideoHash: editing.VideoHash,
				Visibility: editing.Visibility
			});
		}

		setBusy(false);
		setEditing(null);
		await load(me);
	};

	const setCover = async (videoHash, index) => {
		setBusy(true);
		const res = await authPost("http://localhost:3001/dev/setCover", { VideoHash: videoHash, Index: index });
		setBusy(false);
		if (res && res.success) {
			setEditing(prev => ({
				...prev,
				CoverOptions: (prev.CoverOptions || []).map(c => ({ ...c, selected: c.index === index }))
			}));
			await load(me);
		}
	};

	const toggleHide = async video => {
		const Action = video.Hidden ? "unhide" : "hide";
		const res = await authPost("http://localhost:3001/dev/moderateVideo", { VideoHash: video.VideoHash, Action });
		if (res && res.success) {
			await load(me);
		}
	};

	const reviewVideo = async (video, Action) => {
		let Reason;
		if (Action === "reject") {
			Reason = window.prompt(`请输入拒绝“${video.Title}”的原因（可留空）：`, "");
			if (Reason === null) return;
		}
		const res = await authPost("http://localhost:3001/dev/moderateVideo", { VideoHash: video.VideoHash, Action, Reason });
		if (res && res.success) {
			await load(me);
		}
	};

	const deleteVideo = async video => {
		if (!window.confirm(`确定永久删除视频“${video.Title}”吗？此操作无法撤销。`)) return;
		const res = await authGet(`http://localhost:3001/dev/deleteVideo?videoHash=${video.VideoHash}`);
		if (res && res.success) {
			await load(me);
		}
	};

	if (me === undefined || isLoading) {
		return <SpinnerCentered />;
	}

	const isAdmin = Boolean(me && me.IsAdmin);
	const myCount = videos.filter(v => v.IsMine).length;
	const pendingCount = videos.filter(v => v.ReviewStatus === "pending").length;

	return (
		<PageWrapper>
			<HeaderCard>
				<div>
					<strong style={{ fontSize: 18 }}>
						视频管理
						<RoleBadge admin={isAdmin}>{isAdmin ? "管理员" : "普通账号"}</RoleBadge>
					</strong>
					<RoleSub>
						{isAdmin
							? "拥有全站管理权限：可编辑/隐藏/删除所有视频、管理标签、审核举报与管理用户。"
							: "可管理自己上传的视频（编辑标题与简介、切换公开/私密、更换封面、删除视频）。"}
					</RoleSub>
				</div>
				<ActionLinks>
					<Link to="/post" className="primary">＋ 发布视频</Link>
					<Link to="/playlists">播放列表</Link>
					{isAdmin && <Link to="/moderation">🛡️ 内容审核</Link>}
					{isAdmin && <Link to="/settings">⚙️ 用户与标签</Link>}
				</ActionLinks>
			</HeaderCard>

			<Controls>
				{isAdmin ? (
					<TabRow>
						<TabBtn type="button" active={tab === "all"} onClick={() => setTab("all")}>
							全部视频 ({videos.length})
						</TabBtn>
						<TabBtn type="button" active={tab === "pending"} onClick={() => setTab("pending")}>
							待审核 ({pendingCount})
						</TabBtn>
						<TabBtn type="button" active={tab === "mine"} onClick={() => setTab("mine")}>
							我的视频 ({myCount})
						</TabBtn>
					</TabRow>
				) : (
					<strong style={{ fontSize: 15 }}>我的视频 ({videos.length})</strong>
				)}
				<SearchInput
					type="search"
					placeholder="搜索标题、简介或作者…"
					value={query}
					onChange={e => setQuery(e.target.value)}
				/>
			</Controls>

			{filtered.length === 0 ? (
				<p style={{ textAlign: "center", padding: "40px 16px", color: "var(--text-secondary)" }}>
					暂无符合条件的视频。
				</p>
			) : (
				filtered.map(video => (
					<VideoItem key={video.VideoHash}>
						<Thumb to={`/v/${video.VideoHash}`}>
							{video.CoverUrl ? <img src={video.CoverUrl} alt={video.Title} /> : (video.Status || "处理中")}
						</Thumb>
						<Info>
							<VideoTitle to={`/v/${video.VideoHash}`}>{video.Title || "无标题视频"}</VideoTitle>
							<MetaLine>
								@{video.OwnerName || "未知"} · {video.VideoDate} · 👁 {video.ViewCount || 0} · ♥ {video.LikeCount || 0} · 💬 {video.CommentCount || 0}
							</MetaLine>
							<div>
								<Pill bg={video.Visibility === "public" ? "#e6f4ea" : "#fce8e6"} color={video.Visibility === "public" ? "#137333" : "#c5221f"}>
									{video.Visibility === "public" ? "🌍 公开" : "🔒 私密"}
								</Pill>
								{video.Status && video.Status !== "ready" && (
									<Pill bg="#fef7e0" color="#b06000">{video.Status === "processing" ? "处理中" : "转码失败"}</Pill>
								)}
								{video.ReviewStatus === "pending" && (
									<Pill bg="#fef7e0" color="#b06000">⏳ 待审核</Pill>
								)}
								{video.ReviewStatus === "rejected" && (
									<Pill bg="#fce8e6" color="#c5221f">✕ 已拒绝{video.ReviewNote ? `：${video.ReviewNote}` : ""}</Pill>
								)}
								{video.Hidden && <Pill bg="#fce8e6" color="#c5221f">已隐藏</Pill>}
								{isAdmin && (video.Tags || []).map(tag => (
									<Pill key={tag}>#{tag}</Pill>
								))}
							</div>
							<BtnRow>
								<SmallBtn type="button" onClick={() => openEdit(video)}>编辑</SmallBtn>
								{isAdmin && video.ReviewStatus === "pending" && (
									<>
										<SmallBtn type="button" onClick={() => reviewVideo(video, "approve")}>✓ 通过</SmallBtn>
										<SmallBtn type="button" danger onClick={() => reviewVideo(video, "reject")}>✕ 拒绝</SmallBtn>
									</>
								)}
								{isAdmin && video.ReviewStatus === "rejected" && (
									<SmallBtn type="button" onClick={() => reviewVideo(video, "approve")}>重新通过</SmallBtn>
								)}
								{isAdmin && (
									<SmallBtn type="button" onClick={() => toggleHide(video)}>
										{video.Hidden ? "取消隐藏" : "隐藏"}
									</SmallBtn>
								)}
								<SmallBtn type="button" danger onClick={() => deleteVideo(video)}>删除</SmallBtn>
							</BtnRow>
						</Info>
					</VideoItem>
				))
			)}

			{editing && (
				<ModalBackdrop onClick={() => setEditing(null)}>
					<ModalPanel onClick={e => e.stopPropagation()}>
						<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
							<strong style={{ fontSize: 16 }}>编辑视频</strong>
							<button type="button" onClick={() => setEditing(null)} style={{ border: 0, background: "transparent", fontSize: 18, color: "var(--text-primary)", cursor: "pointer" }}>✕</button>
						</div>

						<form onSubmit={saveEdit}>
							<Field>
								<label htmlFor="mv-title">标题</label>
								<input id="mv-title" type="text" maxLength="200" value={editing.Title}
									onChange={e => setEditing({ ...editing, Title: e.target.value })} required />
							</Field>
							<Field>
								<label htmlFor="mv-desc">简介</label>
								<textarea id="mv-desc" rows="3" maxLength="500" value={editing.Description}
									onChange={e => setEditing({ ...editing, Description: e.target.value })} />
							</Field>
							<Field>
								<label htmlFor="mv-date">日期</label>
								<input id="mv-date" type="date" value={editing.VideoDate}
									onChange={e => setEditing({ ...editing, VideoDate: e.target.value })} required />
							</Field>
							<Field>
								<label htmlFor="mv-vis">可见性</label>
								<select id="mv-vis" value={editing.Visibility}
									onChange={e => setEditing({ ...editing, Visibility: e.target.value })}>
									<option value="public">🌍 公开（所有人可见）</option>
									<option value="private">🔒 私密（仅自己、管理员与授权标签可见）</option>
								</select>
							</Field>

							{isAdmin && allTags.length > 0 && (
								<Field>
									<label>管理员标签权限</label>
									<div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
										{allTags.map(({ TagName }) => (
											<label key={TagName} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 400 }}>
												<input
													type="checkbox"
													checked={editing.Tags.includes(TagName)}
													onChange={e => setEditing({
														...editing,
														Tags: e.target.checked
															? [...editing.Tags, TagName]
															: editing.Tags.filter(t => t !== TagName)
													})}
												/>
												{TagName}
											</label>
										))}
									</div>
								</Field>
							)}

							{(editing.CoverOptions || []).length > 0 && (
								<Field>
									<label>更换封面</label>
									<div style={{ display: "flex", gap: 8 }}>
										{editing.CoverOptions.map(c => (
											<button
												key={c.index}
												type="button"
												disabled={busy}
												onClick={() => setCover(editing.VideoHash, c.index)}
												style={{
													padding: 0,
													border: c.selected ? "3px solid #ff0000" : "3px solid transparent",
													borderRadius: 6,
													overflow: "hidden",
													background: "transparent",
													cursor: "pointer"
												}}
											>
												<img src={c.url} alt={`封面 ${c.index + 1}`} style={{ width: 64, height: 112, objectFit: "cover", display: "block" }} />
											</button>
										))}
									</div>
								</Field>
							)}

							{error && <p className="text-danger">{error}</p>}

							<div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
								<SmallBtn type="button" onClick={() => setEditing(null)}>取消</SmallBtn>
								<button
									type="submit"
									disabled={busy}
									style={{
										border: 0,
										borderRadius: 999,
										padding: "6px 18px",
										background: "#ff0000",
										color: "#fff",
										fontSize: 13,
										fontWeight: 600,
										cursor: "pointer"
									}}
								>
									{busy ? "保存中…" : "保存修改"}
								</button>
							</div>
						</form>
					</ModalPanel>
				</ModalBackdrop>
			)}
		</PageWrapper>
	);
}
