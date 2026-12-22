import React, { useEffect, useState } from "react";
import { Button, Form, ProgressBar, Spinner } from "react-bootstrap";
import MobilePage from "../components/MobilePage";
import { authGet, authPost } from "../lib/auth-fetch";
import getMe from "../lib/get-me";
import uploadFile from "../lib/upload-file";

const base = process.env.PUBLIC_URL || "";

// The phone's own date, not the UTC one
const today = () => {
	const now = new Date();
	return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const fileDate = file => {
	const date = new Date(file.lastModified || Date.now());
	return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

// Post a video from a phone: choose or film, add a caption, choose who can watch
export default function Post() {
	const [me, setMe] = useState();
	const [tags, setTags] = useState([]);
	const [file, setFile] = useState(null);
	const [caption, setCaption] = useState("");
	const [visibility, setVisibility] = useState("private");
	const [selectedTags, setSelectedTags] = useState([]);
	const [date, setDate] = useState(today());
	const [showMore, setShowMore] = useState(false);
	const [progress, setProgress] = useState(null);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");
	const [posted, setPosted] = useState(null);
	// Set once the file is on the server, so retrying doesn't send it again
	const [uploadKey, setUploadKey] = useState(null);

	useEffect(() => {
		getMe().then(async result => {
			setMe(result);
			if (result && result.IsAdmin) {
				const res = await authGet("http://localhost:3001/dev/listAllTags");
				setTags((res && res.tags) || []);
			}
		});
	}, []);

	// After posting, wait for the video to be converted so a cover can be chosen
	useEffect(() => {
		if (!posted || posted.Status !== "processing") {
			return undefined;
		}

		const timer = setTimeout(async () => {
			const res = await authGet(`http://localhost:3001/dev/getVideo?videoHash=${posted.VideoHash}`);
			setPosted(res && res.success ? res.video : { ...posted });
		}, 5000);

		return () => clearTimeout(timer);
	}, [posted]);

	const chooseFile = e => {
		const chosen = e.target.files[0];
		setError("");
		setUploadKey(null);

		if (chosen && chosen.size > me.MaxUploadBytes) {
			setError(`That video is too big. The limit is ${me.MaxUploadBytes / 1024 / 1024} MB; try a shorter clip.`);
			setFile(null);
			e.target.value = "";
			return;
		}

		setFile(chosen || null);
		if (chosen) {
			setDate(fileDate(chosen));
		}
	};

	const post = async e => {
		e.preventDefault();
		setError("");
		setProgress(0);

		try {
			let key = uploadKey;

			if (!key) {
				const res = await authPost("http://localhost:3001/dev/createUpload", {
					formData: { fileName: file.name, fileSize: file.size }
				});
				if (!res || !res.success) {
					throw new Error((res && res.message) || "Couldn't start the upload");
				}
				await uploadFile(res.form, file, setProgress);
				key = res.uploadKey;
				setUploadKey(key);
			}

			const saved = await authPost("http://localhost:3001/dev/addVideo", {
				formData: {
					uploadKey: key,
					Description: caption,
					VideoDate: date,
					Visibility: visibility,
					Tags: selectedTags
				}
			});
			if (saved && !saved.success) {
				// The server refused it, so the next try starts with a new upload
				setUploadKey(null);
			}
			if (!saved || !saved.success) {
				throw new Error((saved && saved.message) || "Couldn't save the video");
			}

			setPosted({ VideoHash: saved.VideoHash, Status: "processing" });
		} catch (failure) {
			setError(`${failure.message}. Tap Post to try again.`);
		}
		setProgress(null);
	};

	const chooseCover = async index => {
		const res = await authPost("http://localhost:3001/dev/setCover", { VideoHash: posted.VideoHash, Index: index });
		if (res && res.success) {
			setPosted({
				...posted,
				CoverOptions: posted.CoverOptions.map(x => ({ ...x, selected: x.index === index }))
			});
		}
	};

	const resendEmail = async () => {
		const res = await authPost("http://localhost:3001/dev/sendVerificationEmail", {});
		setNotice(res && res.success ? "Sent. Check your inbox." : (res && res.message) || "Couldn't send the email.");
	};

	const content = () => {
		if (me === undefined) {
			return <Spinner animation="border" />;
		}
		if (!me) {
			return <p>Please <a href={`${base}/`}>log in</a> to post.</p>;
		}
		if (!me.CanPost) {
			return (
				<>
					<p>Confirm your email address before posting. After confirming, reload this page.</p>
					<Button onClick={resendEmail}>Send the confirmation email</Button>
					<p className="mt-2">{notice}</p>
				</>
			);
		}
		if (posted) {
			return (
				<>
					{posted.Status === "processing" && <p><Spinner animation="grow" size="sm" /> Preparing your video… You can leave this page.</p>}
					{posted.Status === "failed" && <p>Sorry, this file couldn&apos;t be converted. Please try another.</p>}
					{posted.Status === "ready" && (
						<>
							<p>Your video is ready.{posted.PendingApproval && " It will be public once the site owner approves it."}</p>
							<p>Choose a cover:</p>
							<div className="d-flex mb-3">
								{(posted.CoverOptions || []).map(cover => (
									<button key={cover.index} type="button" onClick={() => chooseCover(cover.index)}
										className="p-0 mr-2 bg-transparent" style={{ border: cover.selected ? "3px solid #7b2ff7" : "3px solid transparent" }}>
										<img src={cover.url} alt={`Cover ${cover.index + 1}`} style={{ width: 90, height: 160, objectFit: "cover" }} />
									</button>
								))}
							</div>
							<a className="btn btn-primary btn-block" href={`${base}/v/${posted.VideoHash}`}>Watch it</a>
						</>
					)}
					<a className="btn btn-outline-secondary btn-block mt-2" href={`${base}/post`}>Post another</a>
				</>
			);
		}
		if (me.UploadsLeftToday === 0) {
			return <p>You&apos;ve posted your videos for today. Come back tomorrow.</p>;
		}

		return (
			<Form onSubmit={post}>
				<Form.Group>
					{/* Without "capture", phones offer both the camera and the library */}
					<Form.File id="video" accept="video/mp4,video/quicktime,.mp4,.mov" onChange={chooseFile}
						label="Film or choose a video" disabled={progress !== null} required />
					<Form.Text muted>
						Up to {me.MaxUploadBytes / 1024 / 1024} MB
						{me.UploadsLeftToday !== undefined && ` · ${me.UploadsLeftToday} left today`}
					</Form.Text>
				</Form.Group>

				<Form.Control as="textarea" rows={3} maxLength={500} placeholder="Write a caption…"
					value={caption} onChange={e => setCaption(e.target.value)} className="mb-3" style={{ fontSize: 16 }} />

				<Form.Label htmlFor="visibility">Who can watch?</Form.Label>
				<Form.Control as="select" id="visibility" value={visibility} onChange={e => setVisibility(e.target.value)} className="mb-3">
					<option value="private">Private</option>
					<option value="shareable">Anyone with the link</option>
					<option value="public">{me.IsAdmin ? "Public" : "Public (after approval)"}</option>
				</Form.Control>

				<Button variant="link" className="p-0 mb-2" onClick={() => setShowMore(!showMore)}>
					{showMore ? "Less" : "More"}
				</Button>
				{showMore && (
					<div className="mb-3">
						<Form.Label htmlFor="date">Date filmed</Form.Label>
						<Form.Control type="date" id="date" value={date} onChange={e => setDate(e.target.value)} required />
						{tags.map(({ TagName }) => (
							<Form.Check key={TagName} inline type="checkbox" id={`tag-${TagName}`} label={TagName}
								checked={selectedTags.includes(TagName)}
								onChange={e => setSelectedTags(e.target.checked
									? [...selectedTags, TagName]
									: selectedTags.filter(x => x !== TagName))} />
						))}
					</div>
				)}

				{progress !== null && <ProgressBar now={progress} label={`${progress}%`} className="mb-3" />}
				{error && <p className="text-danger" role="alert">{error}</p>}

				<Button type="submit" block disabled={!file || progress !== null}>
					{progress !== null ? "Uploading…" : "Post"}
				</Button>
			</Form>
		);
	};

	return <MobilePage title="New video">{content()}</MobilePage>;
}
