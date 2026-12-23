import "./App.css";
import React from "react";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Browse from "./pages/Browse";
import Watch from "./pages/Watch";
import { createBrowserHistory } from "history";
import { AuthWrapper } from "./components/AuthWrapper";
import Post from "./pages/Post";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import Blog from "./pages/Blog";
import Shorts from "./pages/Shorts";
import Subscriptions from "./pages/Subscriptions";
import Playlists from "./pages/Playlists";
import ManageVideos from "./pages/ManageVideos";
import Terms from "./pages/Terms";
import VerifyEmail from "./pages/VerifyEmail";
import Moderation from "./pages/Moderation";
import { ToastProvider } from "react-toast-notifications";

export const history = createBrowserHistory({
	// eslint-disable-next-line no-undef
	basename: process.env.PUBLIC_URL
});

export default function App() {
	return (
		<AuthWrapper>
			<ToastProvider>
				<Router basename={process.env.PUBLIC_URL}>
					<Routes>
						<Route path="/v/:videoHash" element={<Shorts />} />
						<Route path="/shorts" element={<Shorts />} />
						<Route path="/terms" element={<Terms />} />
						<Route path="/post" element={<Post />} />
						<Route path="/u/:userId" element={<Profile />} />
						<Route path="/verify" element={<VerifyEmail />} />
						<Route path="/*" element={
							<Layout>
								<Routes>
									<Route path="/" exact element={<Browse />} />
									<Route path="/subscriptions" exact element={<Subscriptions />} />
									<Route path="/playlists" exact element={<Playlists />} />
									<Route path="/manage" exact element={<ManageVideos />} />
									<Route path="/blog" exact element={<Blog />} />
									<Route path="/watch/:videoHash" exact element={<Watch />} />
									<Route path="/settings" exact element={<Settings />} />
									<Route path="/moderation" exact element={<Moderation />} />
								</Routes>
							</Layout>
						} />
					</Routes>
				</Router>
			</ToastProvider>
		</AuthWrapper>
	);
}
