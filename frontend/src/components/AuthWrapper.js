import React, { useState, useEffect } from "react";
import { Spinner } from "react-bootstrap";
import { logUserIn, logInAndUpgrade } from "../lib/auth-fetch";
import { Login } from "./Login";

export function AuthWrapper(props) {
	const [isLoading, setIsLoading] = useState(true);
	const [isAuthorized, setIsAuthorized] = useState(false);
	const [hasFailedLoginAttempts, setHasFailedLoginAttempts] = useState(false);

	useEffect(async () => {
		processLogin(false);
	}, []);

	// The spinner is only for the first check, so the form keeps its values while signing in
	const processLogin = async (userInitiatedLogin, hash = undefined, oldHashes = []) => {
		try {
			setHasFailedLoginAttempts(false);

			if (await logUserIn(hash) || await logInAndUpgrade(hash, oldHashes)) {
				setIsAuthorized(true);
			} else if (userInitiatedLogin) {
				setHasFailedLoginAttempts(true);
			}

			setIsLoading(false);
		} catch (e) {
			console.error(e);
			setIsLoading(false);
		}
	};

	const style = {
		centered: {
			position: "absolute",
			left: "50%",
			top: "40%"
		}
	};

	// Open to visitors: shared videos, profiles, the terms and email confirmation.
	// The API still only gives visitors public videos.
	const isOpenPage = ["/v/", "/u/", "/terms", "/verify"].some(path =>
		window.location.pathname.startsWith(`${process.env.PUBLIC_URL || ""}${path}`));

	return (
		<div>
			{isLoading ? (
				<Spinner
					animation="border"
					role="status"
					style={style.centered}
				/>
			) : !isAuthorized && !isOpenPage ? (
				<Login
					processLogin={processLogin}
					hasFailedLoginAttempts={hasFailedLoginAttempts}
				/>
			) : (
				{ ...props.children }
			)}
		</div>
	);
}
