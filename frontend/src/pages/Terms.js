import React from "react";
import MobilePage from "../components/MobilePage";

export default function Terms() {
	return (
		<MobilePage title="Terms and privacy">
			<h5>House rules</h5>
			<ul>
				<li>Post only videos you made, or have permission to share.</li>
				<li>Ask before posting people who can be recognised, and always ask a parent before posting a child.</li>
				<li>No illegal, hateful, violent or sexual content, and no harassment.</li>
				<li>Videos may be removed and accounts blocked at the site owner&apos;s discretion.</li>
				<li>A video you set to Public is shown to everyone only after the site owner approves it.</li>
			</ul>
			<h5>Privacy</h5>
			<ul>
				<li>We keep your username, email address, the videos, comments and likes you add, and a profile photo and bio if you give them.</li>
				<li>They are stored with Amazon Web Services in Canada. Video is delivered through Amazon&apos;s worldwide network.</li>
				<li>Your email is used to confirm your account. It is not shown to other members or sold.</li>
				<li>Anyone with the link can watch a Shareable video. Anyone at all can watch a Public one.</li>
				<li>Ask the site owner to delete your account and videos at any time.</li>
			</ul>
		</MobilePage>
	);
}
