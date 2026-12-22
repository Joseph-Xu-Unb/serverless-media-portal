import React, { useState, useEffect } from "react";
import logo from "../logo.svg";
import { Link, useNavigate } from "react-router-dom";
import "./Layout.css";
import { ReactComponent as HouseIcon } from "../images/home.svg";
import { ReactComponent as ArrowIcon } from "../images/arrow-left.svg";
import { clearSavedHash } from "../lib/local-storage";
import isUserAdmin from "../lib/is-user-admin";

/**
 * HTML based on template:
 * Start Bootstrap - Simple Sidebar (https://startbootstrap.com/template/simple-sidebar)
 */
export default function Layout(props) {
	const [isMenuOpen, setIsMenuOpen] = useState(true);
	const [restrictedLinks, setRestrictedLinks] = useState([]);
	const [showConfirmSignoutBtn, setShowConfirmSignoutBtn] = useState(false);
	const [theme, setTheme] = useState(() => localStorage.getItem("smp_theme") || "light");
	const navigate = useNavigate();

	useEffect(() => {
		document.documentElement.setAttribute("data-theme", theme);
		localStorage.setItem("smp_theme", theme);
	}, [theme]);

	const toggleTheme = () => {
		setTheme(prev => (prev === "dark" ? "light" : "dark"));
	};

	useEffect(() => {
		loadRestrictedLinks();
	}, []);

	const loadRestrictedLinks = async () => {
		const _restrictedLinks = [];

		if (await isUserAdmin()) {
			_restrictedLinks.push(
				<Link key="moderation" to="/moderation" className="list-group-item list-group-item-action bg-dark">
					Moderation
				</Link>
			);

			_restrictedLinks.push(
				<Link key="settings" to="/settings" className="list-group-item list-group-item-action bg-dark">
					Settings
				</Link>
			);
		}

		setRestrictedLinks(_restrictedLinks);
	};

	const onSignOutClicked = () => {
		setShowConfirmSignoutBtn(true);
	};

	const onConfirmSignOutClicked = () => {
		clearSavedHash();
		window.location.reload();
	};

	const onCancelSignoutClicked = () => {
		setShowConfirmSignoutBtn(false);
	};

	return (
		<div className={`d-flex ${isMenuOpen || "toggled"}`} id="wrapper">
			<div className="bg-dark" id="sidebar-wrapper">
				<div className="sidebar-heading">
					<img src={logo} alt="logo" />
					Family Media Portal
				</div>
				<div className="list-group list-group-flush pt-1">
					<Link to="/" className="list-group-item list-group-item-action bg-dark">
						Home
					</Link>
					<Link to="/blog" className="list-group-item list-group-item-action bg-dark">
						Blog
					</Link>
					<Link to="/post" className="list-group-item list-group-item-action bg-dark">
						+ Post a video
					</Link>
					<Link to="/u/me" className="list-group-item list-group-item-action bg-dark">
						My profile
					</Link>
					{restrictedLinks.map(x => x)}
				</div>
			</div>

			<div id="page-content-wrapper">
				<nav className="navbar navbar-expand-lg border-bottom" style={{ justifyContent: "space-between", boxShadow: "none" }}>
					<div className="d-flex align-items-center">
						<button
							className="btn btn-sm mr-2"
							onClick={() => setIsMenuOpen(!isMenuOpen)}
							style={{
								backgroundColor: "var(--bg-elevated)",
								color: "var(--text-primary)",
								border: "1px solid var(--border-color)",
								borderRadius: "999px",
								padding: "6px 12px"
							}}
						>
							☰
						</button>
						<button className="btn btn-info back-btn" onClick={() => navigate(-1)} title="Back">
							<ArrowIcon />
						</button>
						<Link to="/">
							<button className="btn btn-info home-btn" title="Home">
								<HouseIcon />
							</button>
						</Link>
					</div>

					<div className="d-none d-md-flex flex-grow-1 justify-content-center px-3">
						<input
							type="search"
							placeholder="Search..."
							onKeyDown={(e) => {
								if (e.key === "Enter") {
									navigate(`/?q=${encodeURIComponent(e.target.value)}`);
								}
							}}
							style={{
								width: "100%",
								maxWidth: "460px",
								padding: "7px 16px",
								borderRadius: "999px",
								border: "1px solid var(--border-color)",
								backgroundColor: "var(--bg-elevated)",
								color: "var(--text-primary)",
								fontSize: "0.9rem",
								outline: "none"
							}}
						/>
					</div>

					<div className="d-flex align-items-center">
						<Link to="/post" className="btn btn-sm btn-primary mr-2" aria-label="Post a video">+</Link>
						<button
							className="btn btn-sm mr-2"
							onClick={toggleTheme}
							title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
							style={{
								backgroundColor: "var(--bg-elevated)",
								color: "var(--text-primary)",
								border: "1px solid var(--border-color)",
								borderRadius: "8px",
								padding: "5px 10px"
							}}
						>
							{theme === "dark" ? "☀️ Light" : "🌙 Dark"}
						</button>
						<button
							className={`btn btn-default ${!showConfirmSignoutBtn || "d-none"}`}
							onClick={onSignOutClicked}
							style={{
								border: "1px solid var(--border-color)",
								color: "var(--text-primary)",
								backgroundColor: "transparent"
							}}
						>
						Sign Out
						</button>

						<button
							className={`btn btn-secondary mr-1 ${showConfirmSignoutBtn || "d-none"}`}
							onClick={onCancelSignoutClicked}
						>
						Cancel
						</button>

						<button
							className={`btn btn-danger ml-auto ${showConfirmSignoutBtn || "d-none"}`}
							onClick={onConfirmSignOutClicked}
						>
						Confirm sign out
						</button>
					</div>
				</nav>

				<div className="container-fluid">{props.children}</div>
			</div>
		</div>
	);
}
