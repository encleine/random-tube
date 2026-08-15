import { memo } from "react";
import { useTvStore } from "../../store";
import styles from "./styles.module.css";

interface VolumeChunkyProps {
	disabled?: boolean;
	onVolumeChange: (volume: number) => void;
	onMuteToggle: (unmuted: boolean) => void;
}

function VolumeChunky({
	disabled,
	onVolumeChange,
	onMuteToggle,
}: VolumeChunkyProps) {
	const volume = useTvStore((s) => s.volume);
	const isMuted = useTvStore((s) => s.isMuted);
	return (
		<div className={styles.volumeGroup}>
			<span className={styles.volumeLabel} aria-hidden="true">
				VOL
			</span>
			<label className={styles.muteToggle} aria-label="Mute toggle">
				<input
					type="checkbox"
					checked={!isMuted && volume > 0}
					disabled={disabled}
					onChange={(e) => onMuteToggle(e.target.checked)}
				/>
				<span className={styles.toggleTrack}>
					<span className={styles.toggleThumb} />
				</span>
			</label>
			<input
				type="range"
				className={styles.volSlider}
				min="0"
				max="100"
				value={volume}
				disabled={disabled}
				onChange={(e) => onVolumeChange(Number(e.target.value))}
			/>
		</div>
	);
}

export default memo(VolumeChunky);
