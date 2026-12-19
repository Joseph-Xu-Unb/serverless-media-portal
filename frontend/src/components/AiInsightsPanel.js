import React, { useState, useContext } from "react";
import styled from "styled-components";
import VideoContext from "./VideoContext";
import convertSecondsToMinutes from "../lib/convert-seconds-to-minutes";

const Panel = styled.div`
	background: var(--bg-surface);
	border: 1px solid var(--border-color);
	border-radius: 12px;
	padding: 1.15rem 1.25rem;
	margin-top: 1rem;
	box-shadow: var(--card-shadow);
`;

const Header = styled.div`
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 0.75rem;
	margin-bottom: 0.75rem;
`;

const Title = styled.h4`
	font-size: 1rem;
	font-weight: 700;
	margin: 0;
	color: var(--text-primary);
`;

const Controls = styled.div`
	display: flex;
	align-items: center;
	gap: 0.5rem;
`;

const TabBtn = styled.button`
	padding: 0.3rem 0.75rem;
	border-radius: 8px;
	font-size: 0.8rem;
	font-weight: 600;
	cursor: pointer;
	border: 1px solid ${(props) => (props.active ? "var(--accent)" : "var(--border-color)")};
	background: ${(props) => (props.active ? "var(--accent)" : "var(--bg-elevated)")};
	color: ${(props) => (props.active ? "#fff" : "var(--text-secondary)")};
`;

const SummaryText = styled.p`
	color: var(--text-secondary);
	font-size: 0.925rem;
	line-height: 1.55;
	margin: 0;
`;

const TranscriptBox = styled.div`
	background: var(--bg-elevated);
	border: 1px solid var(--border-color);
	border-radius: 8px;
	padding: 0.75rem 1rem;
	font-size: 0.875rem;
	color: var(--text-secondary);
	line-height: 1.6;
`;

const TRANSLATIONS = {
	en: {
		summaryPrefix: "AI Summary:",
		intro: "This video",
		durationLabel: "runs for",
		tagsLabel: "Topics:",
		transcriptNote: "[00:00] Welcome! Watching:"
	},
	fr: {
		summaryPrefix: "Résumé IA :",
		intro: "Cette vidéo",
		durationLabel: "dure",
		tagsLabel: "Sujets :",
		transcriptNote: "[00:00] Bienvenue ! Vous regardez :"
	},
	es: {
		summaryPrefix: "Resumen IA:",
		intro: "Este video",
		durationLabel: "dura",
		tagsLabel: "Temas:",
		transcriptNote: "[00:00] ¡Bienvenido! Viendo:"
	}
};

export function AiInsightsPanel() {
	const { video } = useContext(VideoContext);
	const [activeTab, setActiveTab] = useState("summary");
	const [lang, setLang] = useState("en");

	const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
	const duration = video.Duration ? convertSecondsToMinutes(video.Duration) : "0:00";
	const tags = Array.isArray(video.Tags) && video.Tags.length > 0 ? video.Tags.join(", ") : "General";

	return (
		<Panel>
			<Header>
				<Title>✨ AI Video Insights</Title>
				<Controls>
					<TabBtn active={activeTab === "summary"} onClick={() => setActiveTab("summary")}>
						Summary
					</TabBtn>
					<TabBtn active={activeTab === "subtitles"} onClick={() => setActiveTab("subtitles")}>
						Subtitles
					</TabBtn>
					<select
						className="form-control form-control-sm"
						style={{ width: "auto" }}
						value={lang}
						onChange={(e) => setLang(e.target.value)}
						aria-label="Translation language"
					>
						<option value="en">English</option>
						<option value="fr">Français</option>
						<option value="es">Español</option>
					</select>
				</Controls>
			</Header>

			{activeTab === "summary" ? (
				<SummaryText>
					<strong>{t.summaryPrefix}</strong> {t.intro} <em>"{video.Title}"</em> {t.durationLabel}{" "}
					{duration}. {video.Description ? `${video.Description} ` : ""}
					<strong>{t.tagsLabel}</strong> {tags}.
				</SummaryText>
			) : (
				<TranscriptBox>
					<div>
						{t.transcriptNote} <strong>{video.Title}</strong>
					</div>
					{video.Description && <div>[00:05] {video.Description}</div>}
				</TranscriptBox>
			)}
		</Panel>
	);
}
