import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import "./App.css";
import { fetchVideos } from "./api/videos";
import Controls from "./components/controls";
import Header from "./components/header";
import Rig from "./components/rig";
import Screen from "./components/screen";
import { FALLBACK_VIDEOS } from "./fallback";
import { useTvStore } from "./store";

export default function App() {
	const isFlippingRef = useRef(true);
	const hasBootedRef = useRef(false);
	const shuffleBagRef = useRef<number[]>([]);
	const lastIndexRef = useRef(-1);
	const audioCtxRef = useRef<AudioContext | null>(null);
	const timersRef = useRef<number[]>([]);
	const userMutedRef = useRef(false);

	const setIsFlipping = useCallback((value: boolean) => {
		isFlippingRef.current = value;
		useTvStore.setState({ isFlipping: value });
	}, []);

	const setHasBooted = useCallback((value: boolean) => {
		hasBootedRef.current = value;
		useTvStore.setState({ hasBooted: value });
	}, []);

	// 1. Fetch from the API on load
	const { data, isError, error } = useQuery({
		queryKey: ["videos"],
		queryFn: fetchVideos,
		retry: false,
	});

	// 2. The Catch: If the request fails, load the hardcoded array.
	// (v5 no longer accepts onError in useQuery options; react to isError.)
	useEffect(() => {
		if (!isError) return;
		console.warn("Live API offline. Booting emergency tapes...", error);
		useTvStore.setState({
			playlist: FALLBACK_VIDEOS,
			currentVideo:
				FALLBACK_VIDEOS[Math.floor(Math.random() * FALLBACK_VIDEOS.length)],
		});
	}, [error, isError]);

	useEffect(() => {
		if (!data || data.length === 0) return;
		useTvStore.setState({
			playlist: data,
			currentVideo: data[Math.floor(Math.random() * data.length)],
		});
	}, [data]);

	useEffect(() => {
		const timers = timersRef.current;
		const audioCtx = audioCtxRef.current;
		return () => {
			timers.forEach((t) => {
				window.clearTimeout(t);
			});
			if (audioCtx) void audioCtx.close();
		};
	}, []);

	// Fisher-Yates shuffle bag so a channel never repeats until
	// every other channel has played first.
	const pickRandom = useCallback(() => {
		const playlist = useTvStore.getState().playlist;
		if (playlist.length === 0) return -1;

		let bag = shuffleBagRef.current;

		if (bag.length === 0) {
			const indices = playlist.map((_, i) => i);
			for (let i = indices.length - 1; i > 0; i--) {
				const j = Math.floor(Math.random() * (i + 1));
				[indices[i], indices[j]] = [indices[j], indices[i]];
			}

			// Don't immediately repeat the last video we just watched
			if (indices[0] === lastIndexRef.current && indices.length > 1) {
				[indices[0], indices[1]] = [indices[1], indices[0]];
			}

			bag = indices;
			shuffleBagRef.current = bag;
		}

		const idx = bag.shift() ?? -1;
		lastIndexRef.current = idx;
		return idx;
	}, []);

	const playStaticBlip = useCallback(() => {
		try {
			const Ctx =
				window.AudioContext ??
				(window as unknown as { webkitAudioContext?: typeof AudioContext })
					.webkitAudioContext;
			if (!Ctx) return;

			if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
			const ctx = audioCtxRef.current;
			if (ctx.state === "suspended") void ctx.resume();

			const duration = 0.14;
			const sr = ctx.sampleRate;
			const bufferSize = Math.floor(sr * duration);
			const buffer = ctx.createBuffer(1, bufferSize, sr);
			const data = buffer.getChannelData(0);
			for (let i = 0; i < bufferSize; i++) {
				const decay = 1 - i / bufferSize;
				data[i] = (Math.random() * 2 - 1) * decay;
			}

			const noise = ctx.createBufferSource();
			noise.buffer = buffer;

			const filter = ctx.createBiquadFilter();
			filter.type = "bandpass";
			filter.frequency.value = 2200;
			filter.Q.value = 0.6;

			const gain = ctx.createGain();
			gain.gain.setValueAtTime(0.18, ctx.currentTime);

			noise.connect(filter).connect(gain).connect(ctx.destination);
			noise.start();
		} catch {
			// Static blip is a nice-to-have; fail silently
		}
	}, []);

	const flipChannel = useCallback(() => {
		if (isFlippingRef.current || !hasBootedRef.current) return;

		playStaticBlip();
		useTvStore.setState((s) => ({ channel: s.channel + 1 }));
		setIsFlipping(true);

		timersRef.current.push(
			window.setTimeout(() => {
				const idx = pickRandom();
				if (idx >= 0) {
					const { playlist } = useTvStore.getState();
					useTvStore.setState({ currentVideo: playlist[idx] });
					// The custom element fires a `pause` event right before `ended`,
					// which flips our playing state off. Re-arm it so the next video
					// actually autoplays.
					useTvStore.setState({ isPlaying: true, isPaused: false });
				}
			}, 260),
			window.setTimeout(() => setIsFlipping(false), 550),
		);
	}, [pickRandom, playStaticBlip, setIsFlipping]);

	const handlePlaying = useCallback(() => {
		useTvStore.setState({ isPaused: false, isPlaying: true });

		if (!hasBootedRef.current) {
			setHasBooted(true);
			useTvStore.setState({ flipLabel: "-- SEARCHING --" });
			setIsFlipping(false);
		}
	}, [setHasBooted, setIsFlipping]);

	const handlePause = useCallback(() => {
		useTvStore.setState({ isPlaying: false, isPaused: true });
	}, []);

	const handleResume = useCallback(() => {
		useTvStore.setState({ isPlaying: true });
	}, []);

	const handleVolumeChange = useCallback((value: number) => {
		useTvStore.setState({ volume: value });
		if (value > 0) {
			useTvStore.setState({ isMuted: false });
			userMutedRef.current = false;
		}
	}, []);

	const handleMuteToggle = useCallback((unmuted: boolean) => {
		userMutedRef.current = !unmuted;
		useTvStore.setState({ isMuted: !unmuted });
	}, []);

	const handleError = useCallback(() => {
		console.warn("youtube error - skipping channel");

		if (!hasBootedRef.current) {
			setHasBooted(true);
			useTvStore.setState({ flipLabel: "-- SEARCHING --" });
		}
		setIsFlipping(false);
		flipChannel();
	}, [setHasBooted, setIsFlipping, flipChannel]);

	return (
		<Rig>
			<div className="console">
				<Header />

				<Screen
					onVideoEnd={flipChannel}
					onError={handleError}
					onPlaying={handlePlaying}
					onPause={handlePause}
					onResume={handleResume}
				/>

				<Controls
					onVolumeChange={handleVolumeChange}
					onMuteToggle={handleMuteToggle}
					onNext={flipChannel}
				/>
			</div>
		</Rig>
	);
}
