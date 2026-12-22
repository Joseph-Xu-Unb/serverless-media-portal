import React, { useState } from "react";
import { Button, Card, Form } from "react-bootstrap";
import { Helmet } from "react-helmet";
import styles from "./Login.module.css";
import generateUserHash, { generateLegacyUserHash, sanitizeName } from "../lib/generate-user-hash";
import { authPost } from "../lib/auth-fetch";

export function Login({ processLogin, hasFailedLoginAttempts }) {
	const [name, setName] = useState("");
	const [dateOfBirth, setDateOfBirth] = useState();
	const [password, setPassword] = useState("");
	const [validated, setValidated] = useState(false);
	const [isSigningUp, setIsSigningUp] = useState(false);
	const [isBusy, setIsBusy] = useState(false);
	const [signUpError, setSignUpError] = useState("");

	const onLoginClicked = async (event) => {
		event.preventDefault();
		event.stopPropagation();
		setValidated(true);

		if (!event.currentTarget.checkValidity()) {
			return;
		}

		const hash = generateUserHash(name, dateOfBirth, password);

		if (!isSigningUp) {
			await processLogin(true, hash, generateLegacyUserHash(name, dateOfBirth, password));
			return;
		}

		setSignUpError("");

		// The hash only reads the first 72 bytes, so longer input would ignore part of the password
		const input = `${sanitizeName(name)}/${dateOfBirth}/${password}`;
		if (!sanitizeName(name) || new TextEncoder().encode(input).length > 72) {
			setSignUpError("Please use a shorter name or password.");
			return;
		}

		setIsBusy(true);
		const res = await authPost("http://localhost:3001/dev/register", {
			formData: { UserHash: hash, DisplayName: name.trim() }
		});
		setIsBusy(false);

		if (res && res.success) {
			await processLogin(true, hash);
		} else {
			setSignUpError((res && res.message) || "Sign up failed; please try again.");
		}
	};

	return (
		<>
			<Helmet
				style={[{
					"cssText": `
						body {
							background-color: #f7f9fc;
						}

						#root {
							height: 100vh;
							display: flex;
							justify-content: center;
							align-items: center;
						}
					`
				}]}
			/>

			<Card className={styles["login-card"]}>
				<Card.Body>
					<Form onSubmit={async (e) => onLoginClicked(e)} validated={validated}>
						<Form.Group className="mb-2">
							<Form.Label className={`mb-1 ${styles.label}`}>Your name:</Form.Label>
							<Form.Control
								type="text"
								placeholder="John Smith"
								onChange={e => setName(e.target.value)}
								minLength="1"
								required
							/>
							<Form.Control.Feedback type="invalid">
								Please provide your name
							</Form.Control.Feedback>
						</Form.Group>

						<Form.Group className="mb-2">
							<Form.Label className={`mb-1 ${styles.label}`}>
								Your date of birth:
							</Form.Label>
							<Form.Control
								type="date"
								onChange={e => setDateOfBirth(e.target.value)}
								required
							/>
							<Form.Control.Feedback type="invalid">
								Please provide your D.O.B.
							</Form.Control.Feedback>
						</Form.Group>

						<Form.Group className="mb-4">
							<Form.Label className={`mb-1 ${styles.label}`}>
								Password:
							</Form.Label>
							<Form.Control
								type="password"
								onChange={e => setPassword(e.target.value)}
								minLength={isSigningUp ? 8 : undefined}
								required
							/>
							<Form.Control.Feedback type="invalid">
								{isSigningUp ? "Use at least 8 characters" : "Please supply the password"}
							</Form.Control.Feedback>
						</Form.Group>

						<Button
							type="submit"
							variant="success"
							block
							disabled={isBusy}
						>
							{isSigningUp ? "Create account" : "Login"}
						</Button>
						<Button
							type="button"
							variant="link"
							block
							onClick={() => { setIsSigningUp(!isSigningUp); setSignUpError(""); }}
						>
							{isSigningUp ? "I already have an account" : "New here? Sign up"}
						</Button>
						{signUpError && <div className="text-danger small">{signUpError}</div>}
						<Form.Control.Feedback type="invalid" style={{ display: hasFailedLoginAttempts ? "block" : "none" }}  >
							Login failed; please try again. If you keep getting this error please contact me.
						</Form.Control.Feedback>
					</Form>
				</Card.Body>
			</Card>
		</>
	);
}
