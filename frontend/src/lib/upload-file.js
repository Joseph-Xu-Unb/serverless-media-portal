// Sends a file with S3's upload form. XMLHttpRequest is used because fetch can't report progress.
export default (form, file, onProgress) => new Promise((resolve, reject) => {
	const body = new FormData();
	Object.entries(form.fields).forEach(([key, value]) => body.append(key, value));
	// S3 ignores anything after the file, so it goes last
	body.append("file", file);

	const request = new XMLHttpRequest();
	request.upload.onprogress = e => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
	request.onload = () => (request.status < 300 ? resolve() : reject(new Error("Upload refused")));
	request.onerror = () => reject(new Error("Connection lost"));
	request.open("POST", form.url);
	request.send(body);
});
