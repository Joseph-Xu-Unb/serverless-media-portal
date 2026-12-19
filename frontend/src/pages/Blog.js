import React, { useState, useEffect } from "react";
import styled from "styled-components";
import isUserAdmin from "../lib/is-user-admin";

const STORAGE_KEY = "smp_blog_articles_v1";

const DEFAULT_ARTICLES = [
	{
		id: "welcome-vlog",
		title: "Welcome to My Personal Vlog & Blog",
		date: new Date().toISOString().slice(0, 10),
		excerpt: "Launching my serverless media & blog portal on AWS with CloudFront HTTPS.",
		content:
			"This space brings together my short-form vlogs, travel notes, and behind-the-scenes stories. Everything runs on a serverless AWS architecture with S3, CloudFront, DynamoDB, and Lambda.",
		visibility: "Public",
		likes: 1,
		tags: ["Announcement", "Tech"]
	}
];

const PageWrapper = styled.div`
	max-width: 1100px;
	margin: 0 auto;
	padding: 1.75rem 1.25rem 3rem;
`;

const HeaderRow = styled.div`
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 1.5rem;
	padding-bottom: 0.75rem;
	border-bottom: 1px solid var(--border-color);
`;

const PageTitle = styled.h2`
	font-size: 1.5rem;
	font-weight: 700;
	margin: 0;
	color: var(--text-primary);
`;

const PrimaryBtn = styled.button`
	background: var(--accent);
	color: #fff;
	border: none;
	border-radius: 8px;
	padding: 0.5rem 1rem;
	font-weight: 600;
	font-size: 0.9rem;
	cursor: pointer;

	&:hover {
		background: var(--accent-hover);
	}
`;

const ArticleList = styled.div`
	display: flex;
	flex-direction: column;
	gap: 1.25rem;
`;

const ArticleCard = styled.article`
	background: var(--bg-surface);
	border: 1px solid var(--border-color);
	border-radius: 12px;
	padding: 1.5rem;
	box-shadow: var(--card-shadow);
`;

const ArticleMeta = styled.div`
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 0.6rem;
	font-size: 0.825rem;
	color: var(--text-muted);
	margin-bottom: 0.5rem;
`;

const Badge = styled.span`
	padding: 2px 8px;
	border-radius: 999px;
	font-size: 0.75rem;
	font-weight: 600;
	background: ${(props) => (props.private ? "rgba(239, 68, 68, 0.15)" : "rgba(16, 185, 129, 0.15)")};
	color: ${(props) => (props.private ? "#ef4444" : "#10b981")};
`;

const ArticleTitle = styled.h3`
	font-size: 1.25rem;
	font-weight: 700;
	color: var(--text-primary);
	margin: 0 0 0.5rem;
`;

const ArticleBody = styled.p`
	color: var(--text-secondary);
	font-size: 0.95rem;
	line-height: 1.6;
	white-space: pre-wrap;
	margin: 0 0 1rem;
`;

const ActionsRow = styled.div`
	display: flex;
	align-items: center;
	gap: 0.75rem;
`;

const LikeBtn = styled.button`
	background: var(--bg-elevated);
	color: var(--text-primary);
	border: 1px solid var(--border-color);
	border-radius: 8px;
	padding: 0.35rem 0.75rem;
	font-size: 0.85rem;
	cursor: pointer;

	&:hover {
		border-color: var(--accent);
	}
`;

const FormCard = styled.form`
	background: var(--bg-surface);
	border: 1px solid var(--border-color);
	border-radius: 12px;
	padding: 1.25rem;
	margin-bottom: 1.5rem;
	display: flex;
	flex-direction: column;
	gap: 0.75rem;
`;

export default function Blog() {
	const [articles, setArticles] = useState(() => {
		try {
			const saved = localStorage.getItem(STORAGE_KEY);
			return saved ? JSON.parse(saved) : DEFAULT_ARTICLES;
		} catch {
			return DEFAULT_ARTICLES;
		}
	});
	const [admin, setAdmin] = useState(false);
	const [showForm, setShowForm] = useState(false);
	const [title, setTitle] = useState("");
	const [content, setContent] = useState("");
	const [visibility, setVisibility] = useState("Public");

	useEffect(() => {
		isUserAdmin().then(setAdmin);
	}, []);

	useEffect(() => {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(articles));
	}, [articles]);

	const handleCreate = (e) => {
		e.preventDefault();
		if (!title.trim() || !content.trim()) return;
		const newPost = {
			id: Date.now().toString(),
			title: title.trim(),
			date: new Date().toISOString().slice(0, 10),
			content: content.trim(),
			visibility,
			likes: 0,
			tags: ["Vlog"]
		};
		setArticles([newPost, ...articles]);
		setTitle("");
		setContent("");
		setVisibility("Public");
		setShowForm(false);
	};

	const handleLike = (id) => {
		setArticles(articles.map((a) => (a.id === id ? { ...a, likes: (a.likes || 0) + 1 } : a)));
	};

	const visibleArticles = admin ? articles : articles.filter((a) => a.visibility === "Public");

	return (
		<PageWrapper>
			<HeaderRow>
				<PageTitle>Blog &amp; Vlog Notes</PageTitle>
				{admin && (
					<PrimaryBtn onClick={() => setShowForm(!showForm)}>
						{showForm ? "Cancel" : "+ New Post"}
					</PrimaryBtn>
				)}
			</HeaderRow>

			{showForm && (
				<FormCard onSubmit={handleCreate}>
					<input
						className="form-control"
						placeholder="Post title..."
						value={title}
						onChange={(e) => setTitle(e.target.value)}
						required
					/>
					<textarea
						className="form-control"
						rows={4}
						placeholder="Write your article or vlog notes..."
						value={content}
						onChange={(e) => setContent(e.target.value)}
						required
					/>
					<div className="d-flex align-items-center justify-content-between">
						<select
							className="form-control"
							style={{ maxWidth: "160px" }}
							value={visibility}
							onChange={(e) => setVisibility(e.target.value)}
						>
							<option value="Public">Public</option>
							<option value="Private">Private</option>
						</select>
						<PrimaryBtn type="submit">Publish Post</PrimaryBtn>
					</div>
				</FormCard>
			)}

			<ArticleList>
				{visibleArticles.map((article) => (
					<ArticleCard key={article.id}>
						<ArticleMeta>
							<span>{article.date}</span>
							<Badge private={article.visibility === "Private"}>{article.visibility}</Badge>
						</ArticleMeta>
						<ArticleTitle>{article.title}</ArticleTitle>
						<ArticleBody>{article.content}</ArticleBody>
						<ActionsRow>
							<LikeBtn onClick={() => handleLike(article.id)}>
								👍 Like ({article.likes || 0})
							</LikeBtn>
						</ActionsRow>
					</ArticleCard>
				))}
			</ArticleList>
		</PageWrapper>
	);
}
