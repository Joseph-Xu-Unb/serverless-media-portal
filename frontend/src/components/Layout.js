import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import "./Layout.css";
import { clearSavedHash } from "../lib/local-storage";
import getMe from "../lib/get-me";
import {
	BackArrowIcon,
	HomeTabIcon,
	SearchIcon,
	ShortsTabIcon,
	SubscriptionsTabIcon,
	YouTubePlayLogo
} from "./YouTubeIcons";

export default function Layout(props) {
	const [me, setMe] = useState(null);
	const [drawerOpen, setDrawerOpen] = useState(false);
	const [searchOpen, setSearchOpen] = useState(false);
	const [searchValue, setSearchValue] = useState("");
	const [showConfirmSignout, setShowConfirmSignout] = useState(false);
	const [theme, setTheme] = useState(() => localStorage.getItem("smp_theme") || "light");
	const navigate = useNavigate();
	const location = useLocation();
	const [searchParams] = useSearchParams();

	useEffect(() => {
		document.documentElement.setAttribute("data-theme", theme);
		localStorage.setItem("smp_theme", theme);
	}, [theme]);

	useEffect(() => {
		getMe().then(setMe);
	}, []);

	useEffect(() => {
		const q = searchParams.get("q") || "";
		setSearchValue(q);
		if (searchParams.get("search") === "1") {
			setSearchOpen(true);
		}
	}, [searchParams]);

	// Allow Browse's Explore compass chip to open the navigation drawer
	useEffect(() => {
		const openDrawer = () => setDrawerOpen(true);
		window.addEventListener("smp:open-drawer", openDrawer);
		return () => window.removeEventListener("smp:open-drawer", openDrawer);
	}, []);

	const submitSearch = e => {
		e.preventDefault();
		const trimmed = searchValue.trim();
		navigate(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/");
		setSearchOpen(false);
	};

	const closeSearch = () => {
		setSearchOpen(false);
		setSearchValue("");
		if (searchParams.get("q") || searchParams.get("search")) {
			navigate("/");
		}
	};

	const signOut = () => {
		clearSavedHash();
		window.location.reload();
	};

	const isHome = location.pathname === "/";
	const isSubs = location.pathname === "/subscriptions";
	const isMe = location.pathname === "/u/me" || (me && location.pathname === `/u/${me.UserId}`);

	return (
		<div className="yt-shell">
			<header className="yt-header">
				{searchOpen ? (
					<form className="yt-search-form" onSubmit={submitSearch}>
						<button type="button" className="yt-icon-btn" onClick={closeSearch} aria-label="返回">
							<BackArrowIcon size={22} />
						</button>
						<input
							type="search"
							className="yt-search-input"
							placeholder="搜索视频…"
							value={searchValue}
							onChange={e => setSearchValue(e.target.value)}
							autoFocus
						/>
						<button type="submit" className="yt-icon-btn" aria-label="搜索">
							<SearchIcon size={20} />
						</button>
					</form>
				) : (
					<>
						<Link to="/" className="yt-brand">
							<YouTubePlayLogo size={24} />
							<span className="yt-brand-text">MediaPortal</span>
						</Link>
						<div className="yt-header-actions">
							<button
								type="button"
								className="yt-icon-btn"
								onClick={() => setSearchOpen(true)}
								aria-label="搜索"
							>
								<SearchIcon size={22} />
							</button>
						</div>
					</>
				)}
			</header>

			<main className="yt-main">{props.children}</main>

			<nav className="yt-bottom-nav" aria-label="主导航">
				<Link to="/" className={`yt-nav-item ${isHome ? "active" : ""}`}>
					<HomeTabIcon active={isHome} />
					<span>首页</span>
				</Link>
				<Link to="/shorts" className="yt-nav-item">
					<ShortsTabIcon active={false} />
					<span>Shorts</span>
				</Link>
				<Link to="/subscriptions" className={`yt-nav-item ${isSubs ? "active" : ""}`}>
					<SubscriptionsTabIcon active={isSubs} />
					<span>订阅</span>
				</Link>
				<Link to="/u/me" className={`yt-nav-item ${isMe ? "active" : ""}`}>
					<span className="yt-nav-avatar">
						{me && me.PhotoUrl
							? <img src={me.PhotoUrl} alt="" />
							: (me && me.DisplayName ? me.DisplayName.charAt(0).toUpperCase() : "我")}
					</span>
					<span>我</span>
				</Link>
			</nav>

			{drawerOpen && (
				<div className="yt-drawer-backdrop" onClick={() => setDrawerOpen(false)}>
					<aside className="yt-drawer" onClick={e => e.stopPropagation()}>
						<div className="yt-drawer-header">
							<Link to="/" className="yt-brand" onClick={() => setDrawerOpen(false)}>
								<YouTubePlayLogo size={22} />
								<span className="yt-brand-text">MediaPortal</span>
							</Link>
							<button type="button" className="yt-icon-btn" onClick={() => setDrawerOpen(false)} aria-label="关闭">
								✕
							</button>
						</div>
						{me && (
							<div style={{ padding: "10px 18px 8px", display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 13 }}>
								<span style={{ fontWeight: 600 }}>{me.DisplayName}</span>
								<span style={{
									padding: "2px 8px",
									borderRadius: 999,
									fontSize: 11,
									fontWeight: 700,
									background: me.IsAdmin ? "#ff0000" : "var(--bg-elevated)",
									color: me.IsAdmin ? "#ffffff" : "var(--text-secondary)"
								}}>
									{me.IsAdmin ? "管理员" : "普通账号"}
								</span>
							</div>
						)}
						<Link to="/post" className="yt-drawer-link" onClick={() => setDrawerOpen(false)}>
							<span>＋</span><span>发布视频</span>
						</Link>
						<Link to="/manage" className="yt-drawer-link" onClick={() => setDrawerOpen(false)}>
							<span>🎬</span><span>视频管理</span>
						</Link>
						<Link to="/playlists" className="yt-drawer-link" onClick={() => setDrawerOpen(false)}>
							<span>📋</span><span>我的播放列表</span>
						</Link>
						<Link to="/" className="yt-drawer-link" onClick={() => setDrawerOpen(false)}>
							<span>🏠</span><span>首页</span>
						</Link>
						<Link to="/shorts" className="yt-drawer-link" onClick={() => setDrawerOpen(false)}>
							<span>⚡</span><span>Shorts</span>
						</Link>
						<Link to="/subscriptions" className="yt-drawer-link" onClick={() => setDrawerOpen(false)}>
							<span>📺</span><span>订阅</span>
						</Link>
						<Link to="/u/me" className="yt-drawer-link" onClick={() => setDrawerOpen(false)}>
							<span>👤</span><span>我的主页</span>
						</Link>
						<Link to="/blog" className="yt-drawer-link" onClick={() => setDrawerOpen(false)}>
							<span>📝</span><span>博客</span>
						</Link>
						{me && me.IsAdmin && (
							<>
								<div className="yt-drawer-divider" />
								<div style={{ padding: "4px 18px", fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase" }}>
									管理员专区
								</div>
								<Link to="/moderation" className="yt-drawer-link" onClick={() => setDrawerOpen(false)}>
									<span>🛡️</span><span>内容审核与举报</span>
								</Link>
								<Link to="/settings" className="yt-drawer-link" onClick={() => setDrawerOpen(false)}>
									<span>⚙️</span><span>用户与标签管理</span>
								</Link>
							</>
						)}
						<div className="yt-drawer-divider" />
						<button
							type="button"
							className="yt-drawer-link"
							onClick={() => setTheme(prev => (prev === "dark" ? "light" : "dark"))}
						>
							<span>{theme === "dark" ? "☀️" : "🌙"}</span>
							<span>{theme === "dark" ? "浅色模式" : "深色模式"}</span>
						</button>
						{!showConfirmSignout ? (
							<button
								type="button"
								className="yt-drawer-link"
								onClick={() => setShowConfirmSignout(true)}
							>
								<span>🚪</span><span>退出登录</span>
							</button>
						) : (
							<div style={{ padding: "8px 18px", display: "flex", gap: 8 }}>
								<button type="button" className="btn btn-sm btn-danger" onClick={signOut}>确认退出</button>
								<button type="button" className="btn btn-sm btn-secondary" onClick={() => setShowConfirmSignout(false)}>取消</button>
							</div>
						)}
					</aside>
				</div>
			)}
		</div>
	);
}
