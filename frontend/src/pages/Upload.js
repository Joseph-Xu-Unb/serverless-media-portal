import React, { useState, useEffect } from "react";
import { Button, Col, Form, Row, Spinner } from "react-bootstrap";
import { authGet, authPost } from "../lib/auth-fetch";
import { useToasts } from "react-toast-notifications";

export default function Upload() {
	const [tags, setTags] = useState([]);
	const [isStatusMessageVisible, setIsStatusMessageVisible] = useState(false);
	const [statusMessage, setStatusMessage] = useState();

	const [videoUploadInProgress, setVideoUploadInProgress] = useState(false);
	const [videoHasBeenUploaded, setVideoHasBeenUploaded] = useState(false);
	const [uploadKey, setUploadKey] = useState();
	const { addToast } = useToasts();

	useEffect(() => {
		loadTags();
	}, []);

	const loadTags = async () => {
		const res = await authGet("http://localhost:3001/dev/listAllTags");

		if (res && res.tags) {
			setTags(res.tags);
		}
	};

	const onSubmit = async e => {
		e.preventDefault();
		if (videoUploadInProgress || !videoHasBeenUploaded) { return; }

		const formData = getFormData(e.target);
		setIsStatusMessageVisible(true);
		setStatusMessage("Uploading form");

		const formUploadResult = await performFormUpload(formData);
		if (formUploadResult.success) {
			setStatusMessage("Saved. The video appears once it has been converted.");
			addNotification("Form submission complete", "success");
		}
	};

	const getFormData = form => {
		const formData = new FormData(form);
		const data = Object.fromEntries(formData.entries());

		return data;
	};

	const performFormUpload = async formData => {
		const data = {
			uploadKey,
			VideoDate: formData.date,
			Title: formData.title,
			Description: formData.description,
			Tags: getSelectedTags(formData)
		};

		const res = await authPost("http://localhost:3001/dev/addVideo", {
			formData: data
		});

		return res;
	};

	const getSelectedTags = formData => {
		const tagNames = tags.map(x => x.TagName);
		const selectedTags = Object.keys(formData).filter(key => tagNames.includes(key));

		return selectedTags;
	};


	const onVideoSelection = async e => {
		setIsStatusMessageVisible(true);
		setVideoUploadInProgress(true);
		const videoFile = e.target.files[0];

		if (isFileValid(videoFile)) {
			await uploadFile(videoFile);
		}
	};

	const isFileValid = file => {
		const fileSizeInMB = Math.floor(file.size / 1024 / 1024);
		if (fileSizeInMB > 512) {
			setStatusMessage("File exceeds 512MB limit");
		} else if (!/\.(mp4|mov)$/i.test(file.name)) {
			setStatusMessage("Please choose an .mp4 or .mov video");
		} else {
			return true;
		}
		setVideoUploadInProgress(false);
	};

	const uploadFile = async videoFile => {
		setStatusMessage("Preparing upload");
		const res = await authPost("http://localhost:3001/dev/createUpload", {
			formData: { fileName: videoFile.name }
		});

		if (res && res.success) {
			setStatusMessage("Performing file upload");
			const body = new FormData();
			Object.entries(res.form.fields).forEach(([key, value]) => body.append(key, value));
			body.append("file", videoFile);
			const upload = await fetch(res.form.url, { method: "POST", body });

			if (upload.ok) {
				setStatusMessage("Video uploaded");
				setUploadKey(res.uploadKey);
				setVideoHasBeenUploaded(true);
				addNotification("Video uploaded", "success");
			} else {
				setStatusMessage("Upload failed. Please try again.");
			}
		} else {
			setStatusMessage((res && res.message) || "Upload failed. Please try again.");
		}

		setVideoUploadInProgress(false);
	};

	const clearForm = () => {
		setIsStatusMessageVisible(false);
		setStatusMessage();
		setVideoUploadInProgress(false);
		setVideoHasBeenUploaded(false);
		setUploadKey();
		document.getElementById("upload-form").reset();
	};

	const addNotification = (msg, type) => {
		addToast(msg, {
			appearance: type,
			autoDismiss: true
		});
	};

	return (
		<Row style={{ padding: "1.75em" }}>
			<Col lg={7} md={10} sm={12}>
				<div className="d-flex">
					<h5>Upload a new video</h5>
					<Button
						variant="secondary"
						size="sm"
						className="ml-auto"
						onClick={() => clearForm()}
					>
						Clear Form
					</Button>
				</div>

				<hr />

				<Form onSubmit={onSubmit} id="upload-form">
					<Form.Row>
						<Form.Label column lg={3}>Video Title:</Form.Label>
						<Col>
							<Form.Control name="title" type="text" minLength="1" required />
						</Col>
					</Form.Row>

					<Form.Row>
						<Form.Label column lg={3}>Taken on:</Form.Label>
						<Col>
							<Form.Control name="date" type="date" required />
						</Col>
					</Form.Row>

					<Form.Row>
						<Form.Label column lg={3}>Description:</Form.Label>
						<Col>
							<Form.Control
								name="description"
								as="textarea"
								placeholder="Description is optional"
								rows={3}
							/>
						</Col>
					</Form.Row>

					<Form.Row>
						<Form.Label column lg={3} className="text-nowrap">Select video:</Form.Label>
						<Col>
							{videoUploadInProgress ? (
								<Spinner animation="grow" size="sm" />
							) : videoHasBeenUploaded ? (
								<div className="pt-2">Uploaded ✓</div>
							) : (
								<Form.Control
									name="file"
									id="file-input"
									type="file"
									style={{ paddingTop: "0.5em" }}
									accept=".mp4,.mov,video/mp4,video/quicktime"
									onChange={async e => await onVideoSelection(e)}
									required
								/>
							)}
						</Col>
					</Form.Row>

					<Form.Row>
						<Form.Label column lg={3}>Select tags:</Form.Label>
						<Col style={{ paddingTop: "10px" }}>
							{tags.length === 0 ? (
								<Spinner animation="grow" size="sm" />
							) : (
								tags.map(tag => (
									<Form.Check
										key={tag.TagName}
										custom
										inline
										label={tag.TagName}
										type="checkbox"
										name={tag.TagName}
										id={tag.TagName}
										value={true}
									/>
								))
							)}
						</Col>
					</Form.Row>

					<hr />

					<Form.Row style={{ flexWrap: "nowrap" }}>
						<Button variant="success" type="submit" className="w-25" disabled={!videoHasBeenUploaded}>
							{videoUploadInProgress ? (
								<Spinner animation="border" size="sm" />
							) : (
								<>Submit</>
							)}
						</Button>

						{!isStatusMessageVisible || (
							<Button variant="secondary" className="w-75 ml-2">
								{statusMessage}
							</Button>
						)}
					</Form.Row>
				</Form>
			</Col>
		</Row>
	);
}