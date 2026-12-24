import React, { useEffect, useState } from "react";
import { Badge, Button, Card, Table } from "react-bootstrap";
import SpinnerCentered from "../components/SpinnerCentered";
import { authGet, authPost } from "../lib/auth-fetch";

const base = process.env.PUBLIC_URL || "";

// Admin screen: approve/reject new uploads, handle reports, hide videos, block accounts
export default function Moderation() {
	const [data, setData] = useState(null);
	const [error, setError] = useState("");

	const load = async () => {
		const res = await authGet("http://localhost:3001/dev/listModeration");

		if (res && res.success) {
			setData(res);
		} else {
			setData({ videos: [], users: [] });
			setError("无法加载审核列表，仅管理员可访问此页面。");
		}
	};

	useEffect(() => {
		load();
	}, []);

	const send = async (route, body) => {
		setError("");
		const res = await authPost(`http://localhost:3001/dev/${route}`, body);

		if (!res || !res.success) {
			setError((res && res.message) || "操作失败，请重试。");
		}
		await load();
	};

	const rejectVideo = video => {
		const reason = window.prompt(`请输入拒绝“${video.Title}”的原因（可留空）：`, "");
		if (reason === null) return;
		send("moderateVideo", { VideoHash: video.VideoHash, Action: "reject", Reason: reason });
	};

	if (!data) {
		return <SpinnerCentered />;
	}

	const pendingVideos = data.videos.filter(v => v.ReviewStatus === "pending");
	const otherVideos = data.videos.filter(v => v.ReviewStatus !== "pending");

	return (
		<div className="py-3 px-2">
			<h5 className="mb-3">
				待审核发布的视频{" "}
				<Badge variant={pendingVideos.length > 0 ? "warning" : "secondary"}>{pendingVideos.length}</Badge>
			</h5>
			{error && <p className="text-danger" role="alert">{error}</p>}
			{pendingVideos.length === 0 && <p className="text-muted">暂无待审核的视频。</p>}
			{pendingVideos.map(video => (
				<Card key={video.VideoHash} className="mb-2">
					<Card.Body>
						<a href={`${base}/v/${video.VideoHash}`} title="点击预览视频">
							<img src={video.CoverUrl} alt="" height="104" className="float-right ml-2 rounded" style={{ objectFit: "cover" }} />
						</a>
						<Badge variant="warning" className="mr-2">待审核</Badge>
						<strong>{video.Title}</strong>{" "}
						<small className="text-muted">by @{video.OwnerName || "未知"}</small>
						<div className="mt-1 mb-2">{video.Description}</div>
						<div>
							<Button size="sm" variant="success" className="mr-2"
								onClick={() => send("moderateVideo", { VideoHash: video.VideoHash, Action: "approve" })}>
								✓ 通过发布
							</Button>
							<Button size="sm" variant="outline-danger" className="mr-2"
								onClick={() => rejectVideo(video)}>
								✕ 拒绝
							</Button>
							<a className="btn btn-sm btn-outline-secondary" href={`${base}/v/${video.VideoHash}`}>
								预览播放
							</a>
						</div>
					</Card.Body>
				</Card>
			))}

			<h5 className="mt-4 mb-3">被举报 / 已隐藏 / 已拒绝</h5>
			{otherVideos.length === 0 && <p className="text-muted">暂无其他需处理的视频。</p>}
			{otherVideos.map(video => (
				<Card key={video.VideoHash} className="mb-2">
					<Card.Body>
						<a href={`${base}/v/${video.VideoHash}`}>
							<img src={video.CoverUrl} alt="" height="96" className="float-right ml-2 rounded" style={{ objectFit: "cover" }} />
						</a>
						<strong>{video.Title}</strong>{" "}
						<small className="text-muted">by @{video.OwnerName || "未知"}</small>
						<div>{video.Description}</div>
						<div className="my-1">
							{video.ReviewStatus === "rejected" && (
								<Badge variant="danger" className="mr-1">
									已拒绝{video.ReviewNote ? `：${video.ReviewNote}` : ""}
								</Badge>
							)}
							{video.Hidden && <Badge variant="secondary" className="mr-1">已隐藏</Badge>}
							{(video.Reports || []).map(report => (
								<div key={report.UserId}>⚑ {report.DisplayName || "用户"}：{report.Reason || "未填写原因"}</div>
							))}
						</div>
						{video.ReviewStatus === "rejected" && (
							<Button size="sm" variant="outline-success" className="mr-1"
								onClick={() => send("moderateVideo", { VideoHash: video.VideoHash, Action: "approve" })}>
								重新通过
							</Button>
						)}
						{video.OwnerBlocked ? (
							<span className="mr-1">作者已被封禁</span>
						) : (
							<Button size="sm" variant={video.Hidden ? "outline-secondary" : "danger"} className="mr-1"
								onClick={() => send("moderateVideo", { VideoHash: video.VideoHash, Action: video.Hidden ? "unhide" : "hide" })}>
								{video.Hidden ? "取消隐藏" : "隐藏"}
							</Button>
						)}
						{(video.Reports || []).length > 0 && (
							<Button size="sm" variant="outline-secondary"
								onClick={() => send("moderateVideo", { VideoHash: video.VideoHash, Action: "dismiss" })}>忽略举报</Button>
						)}
					</Card.Body>
				</Card>
			))}

			<h5 className="mt-4">成员管理</h5>
			<Table size="sm" responsive>
				<tbody>
					{data.users.filter(x => !x.IsAdmin).map(user => (
						<tr key={user.UserId}>
							<td><a href={`${base}/u/${user.UserId}`}>{user.DisplayName}</a></td>
							<td>{user.Email}</td>
							<td className="text-right text-nowrap">
								{!user.EmailVerified && (
									<Button size="sm" variant="outline-success" className="mr-1"
										onClick={() => send("setUserStatus", { UserId: user.UserId, EmailVerified: true })}>认证邮箱</Button>
								)}
								<Button size="sm" variant={user.Blocked ? "outline-secondary" : "outline-danger"}
									onClick={() => {
										if (user.Blocked || window.confirm(`确定封禁 ${user.DisplayName} 并下架其所有视频吗？`)) {
											send("setUserStatus", { UserId: user.UserId, Blocked: !user.Blocked });
										}
									}}>
									{user.Blocked ? "解封" : "封禁"}
								</Button>
							</td>
						</tr>
					))}
				</tbody>
			</Table>
		</div>
	);
}
