import React, { useState, useEffect, useRef } from "react";
import { Spinner } from "react-bootstrap";
import styled from "styled-components";
import { authGet } from "../lib/auth-fetch";

const ThumbnailImage = styled.img`
	border: 2px solid #FFF;
	margin: 5px;
	opacity: 0.85;

	&.selected-thumbnail {
		border-color: #FFF;
		box-shadow: 1px 1px 5px 0px #263e51;
		opacity: 1;
	}

	&:hover {
		cursor: pointer;
	}
`;

const ThumbnailLoadingPlaceholder = styled.div`
	width: 84px;
	font-size: 0.8em;
	text-align: center;
	font-weight: bold;
	height: 140px;
	background-color: #dfdfdf;
	padding-top: 20px;
	display: inline-block;
`;

// Waits for the three covers that are generated after an upload, then lets you pick one
export function ThumbnailSelector({ videoName, onThumbnailSelected }) {
	const [covers, setCovers] = useState([]);
	const [selected, setSelected] = useState();
	const [isWaiting, setIsWaiting] = useState(true);
	const hasSelected = useRef(false);

	const select = name => {
		setSelected(name);
		onThumbnailSelected(name);
	};

	useEffect(() => {
		let isCancelled = false;
		let timer;

		const poll = async attempt => {
			const res = await authGet(`http://localhost:3001/dev/getUploadCovers?videoName=${encodeURIComponent(videoName)}`);
			if (isCancelled) {
				return;
			}

			const found = (res && res.covers) || [];
			setCovers(found);
			if (found.length && !hasSelected.current) {
				hasSelected.current = true;
				select(found[0].name);
			}

			if (found.length < 3 && attempt < 15) {
				timer = setTimeout(() => poll(attempt + 1), 4000);
			} else {
				setIsWaiting(false);
			}
		};

		poll(1);
		return () => {
			isCancelled = true;
			clearTimeout(timer);
		};
	}, [videoName]);

	return (
		<div>
			{covers.map(cover => (
				<ThumbnailImage
					src={cover.url}
					alt=""
					height="140"
					key={cover.name}
					className={selected === cover.name ? "selected-thumbnail" : ""}
					onClick={() => select(cover.name)}
				/>
			))}

			{isWaiting && (
				<ThumbnailLoadingPlaceholder>
					<Spinner animation="grow" size="sm" />
					<div>Fetching thumbnails</div>
				</ThumbnailLoadingPlaceholder>
			)}
		</div>
	);
}
