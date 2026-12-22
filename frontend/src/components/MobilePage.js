import React from "react";
import styled from "styled-components";

const base = process.env.PUBLIC_URL || "";

// A simple phone-first page used outside the sidebar layout
export default function MobilePage({ title, children }) {
	return (
		<Page>
			<Bar>
				<a href={`${base}/`}>‹ Home</a>
				<strong>{title}</strong>
				<span />
			</Bar>
			<Body>{children}</Body>
		</Page>
	);
}

const Page = styled.div`
	min-height: 100vh;
	background: #fff;
	color: #1f1f2e;
`;

const Bar = styled.div`
	display: grid;
	grid-template-columns: 72px 1fr 72px;
	align-items: center;
	text-align: center;
	padding: 12px 16px;
	border-bottom: 1px solid #eee;

	a { color: #1f1f2e; text-align: left; }
`;

const Body = styled.div`
	max-width: 560px;
	margin: 0 auto;
	padding: 16px;
`;
