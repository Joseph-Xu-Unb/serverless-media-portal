import React from "react";

export function YouTubePlayLogo({ size = 28 }) {
	return (
		<svg width={size * 1.42} height={size} viewBox="0 0 40 28" fill="none" aria-hidden="true">
			<rect x="0" y="0" width="40" height="28" rx="8" fill="#FF0000" />
			<path d="M16 8.5L27 14L16 19.5V8.5Z" fill="#FFFFFF" />
		</svg>
	);
}

export function ShortsBrandIcon({ size = 22 }) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
			<path
				d="M17.77 10.32l-1.2-.5L18 9.06c1.84-.96 2.53-3.23 1.56-5.06s-3.24-2.53-5.07-1.56L6 6.94c-1.29.68-2.07 2.04-2 3.49.07 1.42.93 2.67 2.22 3.25.03.01 1.2.5 1.2.5L6 14.93c-1.83.97-2.53 3.24-1.56 5.07.97 1.83 3.24 2.53 5.07 1.56l8.5-4.5c1.29-.68 2.06-2.04 1.99-3.49-.07-1.42-.94-2.68-2.23-3.25z"
				fill="#FF0000"
			/>
			<path d="M10 14.65V9.35L15 12L10 14.65Z" fill="#FFFFFF" />
		</svg>
	);
}

export function HomeTabIcon({ active }) {
	return active ? (
		<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
			<path d="M4 10.5V20h5v-6h6v6h5v-9.5L12 3.5 4 10.5z" />
		</svg>
	) : (
		<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
			<path d="M4 10.5V20h5v-6h6v6h5v-9.5L12 3.5 4 10.5z" />
		</svg>
	);
}

export function ShortsTabIcon({ active }) {
	return (
		<svg width="24" height="24" viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
			<path d="M15.8 3.6c1.5-.8 3.4-.2 4.1 1.3.7 1.5.1 3.3-1.4 4.1l-1.5.8 1.1.5c1.1.5 1.8 1.6 1.8 2.8 0 1.2-.7 2.3-1.8 2.8l-7.9 4.2c-1.5.8-3.4.2-4.1-1.3-.7-1.5-.1-3.3 1.4-4.1l1.5-.8-1.1-.5c-1.1-.5-1.8-1.6-1.8-2.8 0-1.2.7-2.3 1.8-2.8l7.9-4.2z" />
			<path d="M10.2 9.4v5.2L15 12l-4.8-2.6z" fill={active ? "#ffffff" : "currentColor"} stroke="none" />
		</svg>
	);
}

export function SubscriptionsTabIcon({ active }) {
	return (
		<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
			<path d="M7 4h10" strokeLinecap="round" />
			<path d="M5 7h14" strokeLinecap="round" />
			<rect x="3" y="10" width="18" height="10" rx="2" fill={active ? "currentColor" : "none"} />
			<path d="M10.5 13v4l3.8-2-3.8-2z" fill={active ? "#ffffff" : "currentColor"} stroke="none" />
		</svg>
	);
}

export function CompassIcon() {
	return (
		<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
			<circle cx="12" cy="12" r="9" />
			<polygon points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5" fill="currentColor" stroke="none" />
		</svg>
	);
}

export function SearchIcon({ size = 22 }) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<circle cx="10.5" cy="10.5" r="7" />
			<line x1="16" y1="16" x2="21" y2="21" />
		</svg>
	);
}

export function KebabIcon({ size = 20 }) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
			<circle cx="12" cy="5" r="1.8" />
			<circle cx="12" cy="12" r="1.8" />
			<circle cx="12" cy="19" r="1.8" />
		</svg>
	);
}

export function BackArrowIcon({ size = 24 }) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<line x1="19" y1="12" x2="5" y2="12" />
			<polyline points="12 19 5 12 12 5" />
		</svg>
	);
}

export function HeartIcon({ liked, size = 28 }) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill={liked ? "#ff0000" : "none"} stroke={liked ? "#ff0000" : "currentColor"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
		</svg>
	);
}

export function CommentIcon({ size = 28 }) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
			<line x1="8" y1="10" x2="16" y2="10" />
			<line x1="8" y1="14" x2="13" y2="14" />
		</svg>
	);
}

export function ShareIcon({ size = 28 }) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<path d="M14 5l7 6-7 6v-4c-5 0-8.5 1.6-11 5 1-5 4-10 11-11V5z" />
		</svg>
	);
}

export function BellIcon({ size = 22 }) {
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
			<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
			<path d="M13.73 21a2 2 0 0 1-3.46 0" />
		</svg>
	);
}
