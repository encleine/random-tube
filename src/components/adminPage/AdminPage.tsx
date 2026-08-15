import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import ReactPlayer from "react-player";
import {
	createVideo,
	deleteVideo,
	fetchVideos,
	updateVideo,
} from "../../api/videos";
import { useAuthStore } from "../../auth";
import { FALLBACK_VIDEOS } from "../../fallback";
import { useTvStore, type Video } from "../../store";
import Button from "../button";
import LoginScreen from "../loginScreen";
import Pager from "../pager";
import VideoTable from "../videoTable";
import VolumeChunky from "../volumeChunky";
import styles from "./styles.module.css";

type Mode = "local" | "api";

const ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

const PAGE_SIZE = 10;

function extractVideoId(input: string): string {
	const trimmed = input.trim();
	if (ID_PATTERN.test(trimmed)) return trimmed;

	const match =
		trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/) ??
		trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
	return match?.[1] ?? "";
}

function VideoPreview({ videoId }: { videoId: string }) {
	const url = videoId ? `https://www.youtube.com/watch?v=${videoId}` : null;
	const volume = useTvStore((s) => s.volume);
	const isMuted = useTvStore((s) => s.isMuted);

	return (
		<div className={styles.preview}>
			{url ? (
				<ReactPlayer
					className={styles.previewPlayer}
					src={url}
					playing
					volume={volume / 100}
					muted={isMuted}
					width="100%"
					height="100%"
					config={{
						youtube: {
							disablekb: 1,
							rel: 0,
						},
					}}
				/>
			) : (
				<div className={styles.previewEmpty}>
					<div className={styles.previewStatic} />
					<span className={styles.previewLabel}>NO SIGNAL</span>
					<span className={styles.previewSub}>
						paste a YouTube url to preview
					</span>
				</div>
			)}
		</div>
	);
}

function AdminPage() {
	const queryClient = useQueryClient();
	const playlist = useTvStore((s) => s.playlist);
	const token = useAuthStore((s) => s.token);
	const logout = useAuthStore((s) => s.logout);
	const [mode, setMode] = useState<Mode>("local");
	const [modalOpen, setModalOpen] = useState(false);
	const [editing, setEditing] = useState<Video | null>(null);
	const [label, setLabel] = useState("");
	const [url, setUrl] = useState("");
	const [formError, setFormError] = useState<string | null>(null);
	const [page, setPage] = useState(1);
	const seededLocalRef = useRef(false);

	// Dev/local mode: no backend needed, seed a sample playlist into the
	// global store once so the dashboard has something to show.
	useEffect(() => {
		if (mode !== "local" || seededLocalRef.current) return;
		if (useTvStore.getState().playlist.length === 0) {
			useTvStore.setState({ playlist: FALLBACK_VIDEOS });
		}
		seededLocalRef.current = true;
	}, [mode]);

	const {
		data: apiVideos = [],
		isLoading,
		isError,
	} = useQuery({
		queryKey: ["videos"],
		queryFn: fetchVideos,
		enabled: mode === "api",
	});

	const videos = mode === "local" ? playlist : apiVideos;

	const totalPages = Math.max(1, Math.ceil(videos.length / PAGE_SIZE));
	const currentPage = Math.min(page, totalPages);
	const pageItems = videos.slice(
		(currentPage - 1) * PAGE_SIZE,
		currentPage * PAGE_SIZE,
	);

	useEffect(() => {
		setPage((p) => Math.min(p, totalPages));
	}, [totalPages]);

	const previewId = extractVideoId(url);

	const handleVolumeChange = (value: number) => {
		useTvStore.setState({ volume: value });
		if (value > 0) {
			useTvStore.setState({ isMuted: false });
		}
	};

	const handleMuteToggle = (unmuted: boolean) => {
		useTvStore.setState({ isMuted: !unmuted });
	};

	const invalidate = () => {
		queryClient.invalidateQueries({ queryKey: ["videos"] });
	};

	const saveMutation = useMutation({
		mutationFn: (input: Video) => {
			if (mode === "local") {
				if (editing) {
					useTvStore.setState((s) => ({
						playlist: s.playlist.map((v) => (v.id === editing.id ? input : v)),
					}));
				} else {
					useTvStore.setState((s) => ({ playlist: [...s.playlist, input] }));
				}
				return Promise.resolve(input);
			}
			return editing ? updateVideo(editing.id, input) : createVideo(input);
		},
		onSuccess: () => {
			if (mode === "api") invalidate();
			setModalOpen(false);
			setEditing(null);
			setLabel("");
			setUrl("");
			setFormError(null);
		},
		onError: (error) => {
			setFormError(error instanceof Error ? error.message : "save failed");
		},
	});

	const deleteMutation = useMutation({
		mutationFn: (id: string) => {
			if (mode === "local") {
				useTvStore.setState((s) => ({
					playlist: s.playlist.filter((v) => v.id !== id),
				}));
				return Promise.resolve();
			}
			return deleteVideo(id);
		},
		onSuccess: () => {
			if (mode === "api") invalidate();
		},
	});

	const openCreate = () => {
		setEditing(null);
		setLabel("");
		setUrl("");
		setFormError(null);
		setModalOpen(true);
	};

	const openEdit = (video: Video) => {
		setEditing(video);
		setLabel(video.label);
		setUrl(video.id);
		setFormError(null);
		setModalOpen(true);
	};

	const handleSubmit = () => {
		const id = extractVideoId(url);
		if (!id) {
			setFormError("enter a valid YouTube url or video id");
			return;
		}
		if (!label.trim()) {
			setFormError("a label is required");
			return;
		}
		saveMutation.mutate({ id, label: label.trim() });
	};

	if (!token) {
		return <LoginScreen />;
	}

	return (
		<div className={styles.admin}>
			<div className={styles.wrap}>
				<header className={styles.top}>
					<h1 className={styles.heading}>STATION ADMIN</h1>
					<div className={styles.headerActions}>
						<Link to="/" className={styles.backLink}>
							{"\u2190"} back to the TV
						</Link>
						<button type="button" className={styles.logoutBtn} onClick={logout}>
							LOG OUT
						</button>
					</div>
				</header>

				<div className={styles.toolbar}>
					<Button label="ADD VIDEO" onClick={openCreate} />
					<div className={styles.modeSwitch}>
						<button
							type="button"
							className={`${styles.modeBtn} ${
								mode === "local" ? styles.active : ""
							}`}
							onClick={() => setMode("local")}
						>
							LOCAL
						</button>
						<button
							type="button"
							className={`${styles.modeBtn} ${
								mode === "api" ? styles.active : ""
							}`}
							onClick={() => setMode("api")}
						>
							API
						</button>
					</div>
				</div>

				{mode === "local" && (
					<p className={styles.localNote}>
						local mode — no backend. edits go to the in-memory global state.
					</p>
				)}

				{isLoading && <p className={styles.state}>loading…</p>}
				{isError && (
					<p className={styles.state}>couldn't reach /api/v0/videos</p>
				)}

				{videos.length > 0 && (
					<>
						<div className={styles.pagerTop}>
							<Pager
								page={currentPage}
								totalPages={totalPages}
								onPageChange={setPage}
							/>
						</div>
						<div className={styles.tableTop}>
							<VideoTable
								items={pageItems}
								startIndex={(currentPage - 1) * PAGE_SIZE + 1}
								onEdit={openEdit}
								onDelete={(video) => deleteMutation.mutate(video.id)}
								deletePending={deleteMutation.isPending}
							/>
						</div>
					</>
				)}

				{videos.length === 0 && !isLoading && !isError && (
					<p className={styles.state}>no videos yet — add one.</p>
				)}

				{modalOpen && (
					<div className={styles.overlay}>
						<div className={styles.modal}>
							<h2 className={styles.modalTitle}>
								{editing ? "EDIT VIDEO" : "ADD VIDEO"}
							</h2>

							<VideoPreview videoId={previewId} />

							<div className={styles.previewControls}>
								<VolumeChunky
									onVolumeChange={handleVolumeChange}
									onMuteToggle={handleMuteToggle}
								/>
							</div>

							<label className={styles.field}>
								<span className={styles.fieldLabel}>LABEL</span>
								<input
									className={styles.input}
									value={label}
									onChange={(e) => setLabel(e.target.value)}
									placeholder="Track 01 (Offline Mode)"
								/>
							</label>

							<label className={styles.field}>
								<span className={styles.fieldLabel}>YOUTUBE URL OR ID</span>
								<input
									className={styles.input}
									value={url}
									onChange={(e) => setUrl(e.target.value)}
									placeholder="https://www.youtube.com/watch?v=…"
								/>
							</label>

							{formError && <p className={styles.error}>{formError}</p>}

							<div className={styles.modalActions}>
								<Button
									label="SAVE"
									onClick={handleSubmit}
									disabled={saveMutation.isPending}
								/>
								<button
									type="button"
									className={styles.actionBtn}
									onClick={() => setModalOpen(false)}
								>
									CANCEL
								</button>
							</div>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}

export default AdminPage;
