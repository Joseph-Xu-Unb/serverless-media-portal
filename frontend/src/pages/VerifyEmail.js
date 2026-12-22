import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "react-bootstrap";
import MobilePage from "../components/MobilePage";
import { authPost } from "../lib/auth-fetch";

// A button, so that mail scanners opening the link don't use it up
export default function VerifyEmail() {
	const [searchParams] = useSearchParams();
	const [message, setMessage] = useState("");
	const [isBusy, setIsBusy] = useState(false);

	const confirm = async () => {
		setIsBusy(true);
		const res = await authPost("http://localhost:3001/dev/verifyEmail", { token: searchParams.get("token") });
		setMessage(res && res.success
			? "Thank you. Your email is confirmed and you can post videos."
			: "That link didn't work. It may have expired or already been used.");
		setIsBusy(false);
	};

	return (
		<MobilePage title="Confirm email">
			{message
				? <p>{message}</p>
				: <Button block disabled={isBusy} onClick={confirm}>Confirm my email address</Button>}
		</MobilePage>
	);
}
