import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import "./Layout.css";
import { clearSavedHash } from "../lib/local-storage";
import { authGet, authPost } from "../lib/auth-fetch";
import getMe from "../lib/get-me";
import {
	BackArrowIcon,
	BellIcon,
	HomeTabIcon,
	SearchIcon,
	ShortsTabIcon,
	SubscriptionsTabIcon,
	YouTubePlayLogo
} from "./YouTubeIcons";

export default function Layout(props) {
	const [me, setMe] = useState(null);
	const [drawerOpen, setDrawerOpen] = useState(false);
	const [notifOpen, setNotifOpen] = useState(false);
	const [notifications, setNotifications] = useState([]);
	const [unreadCount, setUnreadCount] = useState(0);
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

	const loadNotifications = async () => {
		const res = await authGet("http://localhost:3001/dev/getNotifications");
		if (res && res.success) {
			setNotifications(res.notifications || []);
			setUnreadCount(res.unreadCount || 0);
		}
	};

	useEffect(() => {
		getMe().then(user => {
			setMe(user);
			if (user) {
				loadNotifications();
			}
		});
	}, []);

	useEffect(() => {
		if (!me) return undefined;
		loadNotifications();
		const timer = setInterval(loadNotifications, 30000);
		return () => clearInterval(timer);
	}, [me, location.pathname]);

	const quickReview = async (videoHash, Action) => {
		let Reason;
		if (Action === "reject") {
			Reason = window.prompt("请输入拒绝原因（可留空）：", "");
			if (Reason === null) return;
		}
		const res = await authPost("http://localhost:3001/dev/moderateVideo", { VideoHash: videoHash, Action, Reason });
		if (res && res.success) {
			await loadNotifications();
		}
	};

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
							{me && (
								<button
									type="button"
									className="yt-icon-btn"
									onClick={() => { setNotifOpen(true); loadNotifications(); }}
									aria-label="通知"
								>
									<BellIcon size={21} />
									{unreadCount > 0 && (
										<span className="yt-bell-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>
									)}
								</button>
							)}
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

			{notifOpen && (
				<div className="yt-notif-backdrop" onClick={() => setNotifOpen(false)}>
					<div className="yt-notif-panel" onClick={e => e.stopPropagation()}>
						<div className="yt-notif-header">
							<strong>通知 {unreadCount > 0 ? `(${unreadCount})` : ""}</strong>
							<div style={{ display: "flex", alignItems: "center", gap: 10 }}>
								{me && me.IsAdmin && (
									<Link
										to="/moderation"
										onClick={() => setNotifOpen(false)}
										style={{ fontSize: 13, fontWeight: 600, color: "#ff0000", textDecoration: "none" }}
									>
										进入审核中心 →
									</Link>
								)}
								<button type="button" className="yt-icon-btn" onClick={() => setNotifOpen(false)} aria-label="关闭">
									✕
								</button>
							</div>
						</div>
						<div className="yt-notif-list">
							{notifications.length === 0 ? (
								<p style={{ textAlign: "center", padding: "32px 16px", color: "var(--text-secondary)", margin: 0, fontSize: 14 }}>
									暂无新通知
								</p>
							) : (
								notifications.map(item => (
									<div key={item.Id} className="yt-notif-item">
										{item.CoverUrl && (
											<Link to={`/v/${item.VideoHash}`} onClick={() => setNotifOpen(false)}>
												<img className="yt-notif-thumb" src={item.CoverUrl} alt="" />
											</Link>
										)}
										<div style={{ flex: 1, minWidth: 0 }}>
											<div style={{ fontSize: 14, fontWeight: 600 }}>{item.Title}</div>
											<div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>{item.Message}</div>
											<div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
												{item.Type === "pending_review" && item.CanApprove && (
													<>
														<button
															type="button"
															className="btn btn-sm btn-success"
															onClick={() => quickReview(item.VideoHash, "approve")}
														>
															✓ 通过
														</button>
														<button
															type="button"
															className="btn btn-sm btn-outline-danger"
															onClick={() => quickReview(item.VideoHash, "reject")}
														>
															✕ 拒绝
														</button>
													</>
												)}
												<Link
													to={item.VideoHash ? `/v/${item.VideoHash}` : item.Link}
													className="btn btn-sm btn-outline-secondary"
													onClick={() => setNotifOpen(false)}
												>
													{item.Type === "pending_review" ? "预览" : "查看"}
												</Link>
											</div>
										</div>
									</div>
								))
							)}
						</div>
					</div>
				</div>
			)}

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
