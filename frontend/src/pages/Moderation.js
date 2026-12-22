import React, { useEffect, useState } from "react";
import { Badge, Button, Card, Table } from "react-bootstrap";
import SpinnerCentered from "../components/SpinnerCentered";
import { authGet, authPost } from "../lib/auth-fetch";

const base = process.env.PUBLIC_URL || "";

// Admin screen: approve members' public videos, handle reports, block accounts
export default function Moderation() {
	const [data, setData] = useState(null);
	const [error, setError] = useState("");

	const load = async () => {
		const res = await authGet("http://localhost:3001/dev/listModeration");

		if (res && res.success) {
			setData(res);
		} else {
			setData({ videos: [], users: [] });
			setError("Couldn't load. Only admins can see this page.");
		}
	};

	useEffect(() => {
		load();
	}, []);

	const send = async (route, body) => {
		setError("");
		const res = await authPost(`http://localhost:3001/dev/${route}`, body);

		if (!res || !res.success) {
			setError((res && res.message) || "That didn't work.");
		}
		await load();
	};

	if (!data) {
		return <SpinnerCentered />;
	}

	return (
		<div className="py-3 px-1">
			<h5>Videos to review</h5>
			{error && <p className="text-danger" role="alert">{error}</p>}
			{data.videos.length === 0 && <p>Nothing is waiting.</p>}
			{data.videos.map(video => (
				<Card key={video.VideoHash} className="mb-2">
					<Card.Body>
						<a href={`${base}/v/${video.VideoHash}`}>
							<img src={video.CoverUrl} alt="" height="96" className="float-right ml-2" />
						</a>
						<strong>{video.Title}</strong> by {video.OwnerName || "unknown"}
						<div>{video.Description}</div>
						<div className="my-1">
							{video.PendingApproval && <Badge variant="warning" className="mr-1">Wants to be public</Badge>}
							{video.Hidden && <Badge variant="secondary" className="mr-1">Hidden</Badge>}
							{(video.Reports || []).map(report => (
								<div key={report.UserId}>⚑ {report.DisplayName || "Someone"}: {report.Reason || "no reason given"}</div>
							))}
						</div>
						{video.PendingApproval && (
							<Button size="sm" variant="success" className="mr-1"
								onClick={() => send("moderateVideo", {
									VideoHash: video.VideoHash,
									Action: "approve",
									Seen: { Title: video.Title, Description: video.Description }
								})}>Approve</Button>
						)}
						{video.OwnerBlocked ? (
							<span className="mr-1">Owner is blocked</span>
						) : (
							<Button size="sm" variant={video.Hidden ? "outline-secondary" : "danger"} className="mr-1"
								onClick={() => send("moderateVideo", { VideoHash: video.VideoHash, Action: video.Hidden ? "unhide" : "hide" })}>
								{video.Hidden ? "Unhide" : "Hide"}
							</Button>
						)}
						{(video.Reports || []).length > 0 && (
							<Button size="sm" variant="outline-secondary"
								onClick={() => send("moderateVideo", { VideoHash: video.VideoHash, Action: "dismiss" })}>Dismiss reports</Button>
						)}
					</Card.Body>
				</Card>
			))}

			<h5 className="mt-4">Members</h5>
			<Table size="sm" responsive>
				<tbody>
					{data.users.filter(x => !x.IsAdmin).map(user => (
						<tr key={user.UserId}>
							<td><a href={`${base}/u/${user.UserId}`}>{user.DisplayName}</a></td>
							<td>{user.Email}</td>
							<td className="text-right text-nowrap">
								{!user.EmailVerified && (
									<Button size="sm" variant="outline-success" className="mr-1"
										onClick={() => send("setUserStatus", { UserId: user.UserId, EmailVerified: true })}>Verify</Button>
								)}
								<Button size="sm" variant={user.Blocked ? "outline-secondary" : "outline-danger"}
									onClick={() => {
										if (user.Blocked || window.confirm(`Block ${user.DisplayName} and take down their videos?`)) {
											send("setUserStatus", { UserId: user.UserId, Blocked: !user.Blocked });
										}
									}}>
									{user.Blocked ? "Unblock" : "Block"}
								</Button>
							</td>
						</tr>
					))}
				</tbody>
			</Table>
		</div>
	);
}
