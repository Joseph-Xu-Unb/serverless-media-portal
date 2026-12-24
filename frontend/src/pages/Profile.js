import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Button, Spinner } from "react-bootstrap";
import styled from "styled-components";
import MobilePage from "../components/MobilePage";
import ManageVideoSheet from "../components/ManageVideoSheet";
import { authPost } from "../lib/auth-fetch";
import loadProfile from "../lib/load-profile";
import uploadFile from "../lib/upload-file";
import getMe from "../lib/get-me";

const base = process.env.PUBLIC_URL || "";

// What the owner should know about a video at a glance
const status = video => {
	if (video.Status === "processing") return "处理中…";
	if (video.Status === "failed") return "转码失败";
	if (video.ReviewStatus === "pending") return "待审核";
	if (video.ReviewStatus === "rejected") return "已拒绝";
	if (video.Hidden) return "已隐藏";
	if (video.Visibility === "private") return "🔒";
	return "";
};

export default function Profile() {
	const { userId } = useParams();
	const [data, setData] = useState(undefined);
	const [managing, setManaging] = useState(null);
	const [isEditing, setIsEditing] = useState(false);
	const [bio, setBio] = useState("");
	const [error, setError] = useState("");
	const [me, setMe] = useState(null);

	const load = async () => setData(await loadProfile(userId));

	useEffect(() => {
		load();
		getMe().then(setMe);
	}, [userId]);

	const save = async body => {
		setError("");
		const res = await authPost("http://localhost:3001/dev/updateProfile", body);
		if (res && res.success) {
			setIsEditing(false);
			await load();
		} else {
			setError((res && res.message) || "Couldn't save.");
		}
	};

	const toggleSubscribe = async () => {
		if (!data || !data.profile || data.profile.IsMe) {
			return;
		}
		const next = !data.profile.IsSubscribed;
		setData(prev => ({ ...prev, profile: { ...prev.profile, IsSubscribed: next } }));
		const res = await authPost("http://localhost:3001/dev/toggleSubscription", {
			TargetUserId: data.profile.UserId,
			Subscribed: next
		});
		if (!res || !res.success) {
			setData(prev => ({ ...prev, profile: { ...prev.profile, IsSubscribed: !next } }));
		}
	};

	const changePhoto = async e => {
		const file = e.target.files[0];
		if (!file) {
			return;
		}
		setError("");
		const res = await authPost("http://localhost:3001/dev/createPhotoUpload", { ContentType: file.type });
		if (!res || !res.success) {
			setError((res && res.message) || "Couldn't upload that picture.");
			return;
		}
		try {
			await uploadFile(res.form, file, () => {});
			await save({ PhotoKey: res.photoKey });
		} catch {
			setError("Couldn't upload that picture. It must be under 5 MB.");
		}
	};

	if (data === undefined) {
		return <MobilePage title="Profile"><Spinner animation="border" /></MobilePage>;
	}
	if (!data) {
		return (
			<MobilePage title="Profile">
				<p>This profile isn&apos;t available. <a href={`${base}/`}>Log in</a> to see your own.</p>
			</MobilePage>
		);
	}

	const { profile, videos } = data;
	// The open sheet follows the latest copy of its video
	const managed = managing && videos.find(x => x.VideoHash === managing);

	return (
		<MobilePage title={profile.DisplayName}>
			<div className="text-center mb-3">
				<Photo>
					{profile.PhotoUrl
						? <img src={profile.PhotoUrl} alt="" />
						: profile.DisplayName.charAt(0).toUpperCase()}
				</Photo>
				<strong>@{profile.DisplayName}</strong>
				{profile.Bio && !isEditing && <div>{profile.Bio}</div>}

				{profile.IsMe && !isEditing && (
					<div className="mt-2" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6 }}>
						{me && (
							<span style={{
								width: "100%",
								marginBottom: 4,
								fontSize: 12,
								fontWeight: 700,
								color: me.IsAdmin ? "#ff0000" : "#606060"
							}}>
								{me.IsAdmin ? "● 管理员账号" : "● 普通账号"}
							</span>
						)}
						<a className="btn btn-sm btn-dark" href={`${base}/post`}>＋ 发布视频</a>
						<a className="btn btn-sm btn-outline-secondary" href={`${base}/manage`}>🎬 视频管理</a>
						<a className="btn btn-sm btn-outline-secondary" href={`${base}/playlists`}>📋 播放列表</a>
						{me && me.IsAdmin && (
							<>
								<a className="btn btn-sm btn-outline-danger" href={`${base}/moderation`}>🛡️ 审核</a>
								<a className="btn btn-sm btn-outline-danger" href={`${base}/settings`}>⚙️ 设置</a>
							</>
						)}
						<Button variant="outline-secondary" size="sm"
							onClick={() => { setBio(profile.Bio); setIsEditing(true); }}>编辑资料</Button>
					</div>
				)}
				{!profile.IsMe && data.isSignedIn && (
					<div className="mt-2">
						<Button
							size="sm"
							variant={profile.IsSubscribed ? "secondary" : "dark"}
							style={{ borderRadius: 999, padding: "5px 18px", fontWeight: 600 }}
							onClick={toggleSubscribe}
						>
							{profile.IsSubscribed ? "已订阅" : "订阅"}
						</Button>
					</div>
				)}
				{isEditing && (
					<div className="mt-2">
						<textarea className="form-control mb-2" rows="2" maxLength="160" value={bio}
							onChange={e => setBio(e.target.value)} placeholder="About you" />
						<label className="btn btn-sm btn-outline-secondary mb-0 mr-2">
							Change photo
							<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={changePhoto} />
						</label>
						<Button size="sm" onClick={() => save({ Bio: bio })}>Save</Button>
					</div>
				)}
				{error && <p className="text-danger" role="alert">{error}</p>}
			</div>

			{videos.length === 0 && <p className="text-center">No videos yet.</p>}
			<Grid>
				{videos.map(video => (
					<Tile key={video.VideoHash}>
						{video.CoverUrl
							? <a href={`${base}/v/${video.VideoHash}?user=${profile.UserId}`}><img src={video.CoverUrl} alt={video.Title} loading="lazy" /></a>
							: <span>{video.Title}</span>}
						{profile.IsMe && status(video) && <Badge>{status(video)}</Badge>}
						{video.CanManage && (
							<More type="button" onClick={() => setManaging(video.VideoHash)} aria-label={`Manage ${video.Title}`}>⋯</More>
						)}
					</Tile>
				))}
			</Grid>

			{managed && (
				<ManageVideoSheet video={managed} onChanged={load} onClose={() => setManaging(null)} />
			)}
		</MobilePage>
	);
}

const Photo = styled.div`
	width: 88px;
	height: 88px;
	margin: 0 auto 8px;
	overflow: hidden;
	border-radius: 50%;
	background: linear-gradient(135deg, #7b2ff7, #f0567a);
	color: #fff;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 2rem;
	font-weight: 700;

	img { width: 100%; height: 100%; object-fit: cover; }
`;

const Grid = styled.div`
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 3px;
`;

const Tile = styled.div`
	position: relative;
	padding-top: 177.78%;
	background: #16161f;
	color: #fff;
	overflow: hidden;

	a, > span {
		position: absolute;
		top: 0;
		right: 0;
		bottom: 0;
		left: 0;
	}

	> span { padding: 8px; font-size: 0.8rem; }
	img { width: 100%; height: 100%; object-fit: cover; }
`;

const Badge = styled.em`
	position: absolute;
	left: 4px;
	bottom: 4px;
	padding: 1px 6px;
	border-radius: 6px;
	background: rgba(0, 0, 0, 0.7);
	font-size: 0.72rem;
	font-style: normal;
`;

const More = styled.button`
	position: absolute;
	top: 4px;
	right: 4px;
	width: 32px;
	height: 32px;
	border: 0;
	border-radius: 50%;
	background: rgba(0, 0, 0, 0.6);
	color: #fff;
`;
