import React, { useState } from "react";
import styled from "styled-components";
import logo from "../logo.svg";
import generateUserHash, { generateBirthdayHashes, generateEmailHash, sanitizeName } from "../lib/generate-user-hash";
import { authPost } from "../lib/auth-fetch";

export function Login({ processLogin, hasFailedLoginAttempts }) {
	const [isSigningUp, setIsSigningUp] = useState(false);
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [isOldAccount, setIsOldAccount] = useState(false);
	const [dateOfBirth, setDateOfBirth] = useState("");
	const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
	const [isBusy, setIsBusy] = useState(false);
	const [error, setError] = useState("");

	const switchMode = signingUp => {
		setIsSigningUp(signingUp);
		setIsOldAccount(false);
		setError("");
	};

	const signUp = async hash => {
		// The hash only reads the first 72 bytes, so longer input would ignore part of the password
		const tooLong = id => new TextEncoder().encode(`${id}/${password}`).length > 72;
		if (name.includes("@")) {
			setError("A username can't contain @.");
			return;
		}
		if (!sanitizeName(name)) {
			setError("Please use letters or numbers in your username.");
			return;
		}
		if (tooLong(sanitizeName(name)) || tooLong(email.trim().toLowerCase())) {
			setError("That's too long together. Please use a shorter password.");
			return;
		}

		const res = await authPost("http://localhost:3001/dev/register", {
			formData: {
				UserHash: hash,
				DisplayName: name.trim(),
				Email: email.trim(),
				EmailHash: generateEmailHash(email, password),
				AcceptedTerms: hasAcceptedTerms
			}
		});

		if (res && res.success) {
			await processLogin(true, hash);
		} else {
			setError((res && res.message) || "Sign up failed. Please try again.");
		}
	};

	const logInByEmail = async () => {
		const res = await authPost("http://localhost:3001/dev/loginWithEmail", {
			EmailHash: generateEmailHash(name, password)
		});

		if (res && res.success) {
			await processLogin(true, res.UserHash);
		} else {
			setError((res && res.message) || "Log in failed. Please try again.");
		}
	};

	const onSubmit = async event => {
		event.preventDefault();
		setError("");
		setIsBusy(true);

		// Let the button repaint before the slow password hashing starts
		await new Promise(resolve => setTimeout(resolve, 30));
		const hash = generateUserHash(name, password);

		if (isSigningUp) {
			await signUp(hash);
		} else if (name.includes("@")) {
			await logInByEmail();
		} else {
			const oldHashes = isOldAccount && dateOfBirth
				? generateBirthdayHashes(name, dateOfBirth, password)
				: [];
			await processLogin(true, hash, oldHashes);
		}

		// Does nothing harmful if a successful login has already removed this form
		setIsBusy(false);
	};

	const message = error || (!isSigningUp && hasFailedLoginAttempts && !isBusy
		? "Wrong username or password. If your account is older, tick the birthday option below."
		: "");

	return (
		<Page>
			<Card>
				<Logo src={logo} alt="" />
				<Heading>{isSigningUp ? "Create your account" : "Welcome back"}</Heading>
				<Sub>Family Media Portal</Sub>

				<Tabs>
					<Tab type="button" active={!isSigningUp} onClick={() => switchMode(false)}>Log in</Tab>
					<Tab type="button" active={isSigningUp} onClick={() => switchMode(true)}>Sign up</Tab>
				</Tabs>

				<form onSubmit={onSubmit}>
					<Input
						aria-label={isSigningUp ? "Username" : "Username or email"}
						placeholder={isSigningUp ? "Username" : "Username or email"}
						autoComplete="username"
						maxLength="75"
						value={name}
						onChange={e => setName(e.target.value)}
						required
					/>

					{isSigningUp && (
						<Input
							aria-label="Email"
							type="email"
							placeholder="Email"
							autoComplete="email"
							maxLength="254"
							value={email}
							onChange={e => setEmail(e.target.value)}
							required
						/>
					)}

					<PasswordRow>
						<Input
							aria-label="Password"
							type={showPassword ? "text" : "password"}
							placeholder={isSigningUp ? "Password (8+ characters)" : "Password"}
							autoComplete={isSigningUp ? "new-password" : "current-password"}
							minLength={isSigningUp ? 8 : undefined}
							value={password}
							onChange={e => setPassword(e.target.value)}
							required
						/>
						<Reveal type="button" onClick={() => setShowPassword(!showPassword)}>
							{showPassword ? "Hide" : "Show"}
						</Reveal>
					</PasswordRow>

					{!isSigningUp && (
						<OldAccount>
							<input type="checkbox" checked={isOldAccount} onChange={e => setIsOldAccount(e.target.checked)} />
							My account used a birthday (asked only once)
						</OldAccount>
					)}

					{!isSigningUp && isOldAccount && (
						<Input
							aria-label="Date of birth"
							type="date"
							value={dateOfBirth}
							onChange={e => setDateOfBirth(e.target.value)}
							required
						/>
					)}

					{isSigningUp && (
						<OldAccount>
							<input type="checkbox" checked={hasAcceptedTerms} onChange={e => setHasAcceptedTerms(e.target.checked)} required />
							<span>
								I accept the <a href={`${process.env.PUBLIC_URL || ""}/terms`} target="_blank" rel="noopener noreferrer">terms and privacy note</a>
							</span>
						</OldAccount>
					)}

					{message && <ErrorText role="alert">{message}</ErrorText>}

					<Submit type="submit" disabled={isBusy}>
						{isBusy ? "Please wait…" : isSigningUp ? "Create account" : "Log in"}
					</Submit>
				</form>
			</Card>
		</Page>
	);
}

const Page = styled.div`
	min-height: 100vh;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 20px;
	background: linear-gradient(145deg, #1b1035 0%, #5b247a 50%, #f0567a 100%);
`;

const Card = styled.div`
	width: 100%;
	max-width: 360px;
	padding: 32px 26px 28px;
	border-radius: 24px;
	background: #fff;
	color: #1f1f2e;
	text-align: center;
	box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
`;

const Logo = styled.img`
	width: 56px;
	height: 56px;
`;

const Heading = styled.h1`
	margin: 10px 0 2px;
	font-size: 1.45rem;
	font-weight: 700;
`;

const Sub = styled.p`
	margin-bottom: 18px;
	color: #8c8fa4;
	font-size: 0.9rem;
`;

const Tabs = styled.div`
	display: flex;
	padding: 4px;
	margin-bottom: 18px;
	border-radius: 999px;
	background: #f1f0f6;
`;

const Tab = styled.button`
	flex: 1;
	padding: 8px;
	border: 0;
	border-radius: 999px;
	font-weight: 600;
	background: ${props => (props.active ? "#fff" : "transparent")};
	color: ${props => (props.active ? "#1f1f2e" : "#8c8fa4")};
	box-shadow: ${props => (props.active ? "0 2px 8px rgba(0, 0, 0, 0.12)" : "none")};
`;

// 16px text stops iPhones zooming in when a field is tapped
const Input = styled.input`
	width: 100%;
	margin-bottom: 12px;
	padding: 12px 14px;
	border: 1px solid #e2e0ec;
	border-radius: 12px;
	font-size: 16px;
	background: #fbfbfd;
	color: #1f1f2e;

	&:focus {
		outline: none;
		border-color: #a23b8c;
		box-shadow: 0 0 0 3px rgba(162, 59, 140, 0.15);
	}
`;

const PasswordRow = styled.div`
	position: relative;

	input { padding-right: 64px; }
`;

const Reveal = styled.button`
	position: absolute;
	right: 10px;
	top: 12px;
	border: 0;
	background: none;
	color: #8c8fa4;
	font-size: 0.8rem;
	font-weight: 600;
`;

const OldAccount = styled.label`
	display: flex;
	align-items: center;
	gap: 8px;
	margin-bottom: 12px;
	font-size: 0.82rem;
	color: #6d6f82;
	text-align: left;
`;

const ErrorText = styled.p`
	color: #c8264c;
	font-size: 0.85rem;
`;

const Submit = styled.button`
	width: 100%;
	margin-top: 4px;
	padding: 13px;
	border: 0;
	border-radius: 12px;
	background: linear-gradient(90deg, #7b2ff7, #f0567a);
	color: #fff;
	font-weight: 700;
	font-size: 1rem;

	&:disabled { opacity: 0.6; }
`;
