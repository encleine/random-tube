import { lazy, memo, Suspense, useCallback, useEffect, useRef } from "react";
import { useTvStore } from "../../store";
import styles from "./styles.module.css";

const ReactPlayer = lazy(() => import("react-player"));

interface YouTubeVideoElement extends HTMLVideoElement {
	api?: {
		mute?: () => void;
		unMute?: () => void;
	};
}

interface ScreenProps {
	onVideoEnd: () => void;
	onError: () => void;
	onPlaying: () => void;
	onPause: () => void;
	onResume: () => void;
}

function Screen({
	onVideoEnd,
	onError,
	onPlaying,
	onPause,
	onResume,
}: ScreenProps) {
	const currentVideoId = useTvStore((s) => s.currentVideo?.id);
	const currentLabel = useTvStore((s) => s.currentVideo?.label ?? "—");
	const playing = useTvStore((s) => s.isPlaying);
	const isPaused = useTvStore((s) => s.isPaused);
	const isFlipping = useTvStore((s) => s.isFlipping);
	const flipLabel = useTvStore((s) => s.flipLabel);

	const videoUrl = currentVideoId
		? `https://www.youtube.com/watch?v=${currentVideoId}`
		: undefined;

	const playerRef = useRef<HTMLVideoElement | null>(null);
	const canvasRef = useRef<HTMLCanvasElement | null>(null);

	// True once the current player has actually started playing. While false,
	// the element is held muted so its autoplay is never blocked by the
	// browser — a freshly loaded unmuted player gets paused, especially on
	// auto-flips (video ended) where there's no user gesture to authorize
	// sound.
	const startedRef = useRef(false);
	const prevFlippingRef = useRef(isFlipping);
	const applyStateRef = useRef<() => void>(() => {});

	// The custom element swaps its internal iframe/YT player whenever `src`
	// changes (i.e. on every channel flip) and dispatches `loadcomplete`
	// each time. Its `muted` setter early-returns when it thinks nothing
	// changed, so a freshly loaded player can come back muted even though
	// the app is unmuted. Re-apply mute AND volume state imperatively, talking
	// to the YouTube API directly to force it.
	//
	// No dependency array: this runs after every render, which re-asserts
	// volume/mute against the player's internal no-deps effect that clobbers
	// them (react-player Player.js). Volume/mute changes live in the store,
	// so Screen itself never re-renders when the user drags the slider.
	useEffect(() => {
		const el = playerRef.current as YouTubeVideoElement | null;
		if (!el) return;

		// A flip is about to swap in a fresh player: hold it muted until it
		// actually plays, so its autoplay is never blocked/paused.
		if (prevFlippingRef.current !== isFlipping) {
			prevFlippingRef.current = isFlipping;
			if (isFlipping) {
				startedRef.current = false;
			}
		}

		const applyState = () => {
			const { volume, isMuted } = useTvStore.getState();
			el.volume = volume / 100;
			if (startedRef.current) {
				el.muted = isMuted;
				if (!isMuted) el.api?.unMute?.();
			} else {
				el.muted = true;
			}
		};
		applyStateRef.current = applyState;

		const onLoadComplete = () => {
			startedRef.current = false;
			applyState();
		};

		const target = el as EventTarget;
		target.addEventListener("loadcomplete", onLoadComplete);
		const unsubscribe = useTvStore.subscribe(applyState);
		applyState();
		return () => {
			target.removeEventListener("loadcomplete", onLoadComplete);
			unsubscribe();
		};
	});

	// The player just reported it's actually playing, so it's now safe to lift
	// the mute that was holding its autoplay through the load.
	const handlePlaying = useCallback(() => {
		startedRef.current = true;
		applyStateRef.current();
		onPlaying();
	}, [onPlaying]);

	// Real tuning static: draws random black/white noise into a canvas while
	// the channel is flipping. Canvas renders identically in every browser,
	// unlike the CSS-only conic-gradient trick (Firefox-only).
	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		const resize = () => {
			const rect = canvas.getBoundingClientRect();
			const dpr = window.devicePixelRatio || 1;
			canvas.width = Math.max(1, Math.round(rect.width * dpr));
			canvas.height = Math.max(1, Math.round(rect.height * dpr));
		};

		let frame: ImageData | null = null;
		const render = () => {
			if (
				!frame ||
				frame.width !== canvas.width ||
				frame.height !== canvas.height
			) {
				frame = ctx.createImageData(canvas.width, canvas.height);
			}
			const data = frame.data;
			// Bright field of white static with sparse dark specks, and ~25%
			// of the non-white specks tinted scan-green or glitch-red.
			for (let i = 0; i < data.length; i += 4) {
				if (Math.random() < 0.8) {
					data[i] = 255;
					data[i + 1] = 255;
					data[i + 2] = 255;
				} else if (Math.random() < 0.25) {
					if (Math.random() < 0.5) {
						data[i] = 61;
						data[i + 1] = 220;
						data[i + 2] = 132;
					} else {
						data[i] = 255;
						data[i + 1] = 59;
						data[i + 2] = 92;
					}
				} else {
					data[i] = 0;
					data[i + 1] = 0;
					data[i + 2] = 0;
				}
				data[i + 3] = 255;
			}
			ctx.putImageData(frame, 0, 0);
		};

		resize();
		window.addEventListener("resize", resize);
		let timer = 0;
		const draw = () => {
			render();
			timer = window.setTimeout(draw, 66);
		};
		if (isFlipping) {
			draw();
		}

		return () => {
			window.removeEventListener("resize", resize);
			window.clearTimeout(timer);
		};
	}, [isFlipping]);

	return (
		<div className={styles.screenWrapper}>
			<div className={styles.screenFrame}>
				<div
					className={`${styles.screen} ${isFlipping ? styles.flipping : ""}`}
				>
					<Suspense fallback={<div className="spinner">Loading player...</div>}>
						<ReactPlayer
							ref={playerRef}
							className={styles.player}
							src={videoUrl}
							playing={playing}
							volume={1}
							muted={true}
							style={{
								position: "absolute",
								inset: 0,
								width: "100%",
								height: "100%",
							}}
							onEnded={onVideoEnd}
							onError={onError}
							onPlaying={handlePlaying}
							onPause={onPause}
							config={{
								youtube: {
									disablekb: 1,
									rel: 0,
								},
							}}
						/>
					</Suspense>

					<button
						type="button"
						className={`${styles.pauseMask} ${isPaused ? styles.visible : ""}`}
						onClick={onResume}
					>
						<svg viewBox="0 0 24 24" className={styles.pauseMaskIcon}>
							<title>Resume</title>
							<polygon points="7 4 20 12 7 20 7 4" />
						</svg>
					</button>
					<canvas ref={canvasRef} className={styles.staticCanvas} />
					<div className={styles.flipLabel}>{flipLabel}</div>
				</div>
			</div>
			<div className={styles.nowPlaying}>
				NOW SURFING: <span>{currentLabel}</span>
			</div>
		</div>
	);
}

export default memo(Screen);
