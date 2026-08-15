import styles from "./styles.module.css";

interface VolumeProps {
	volume: number; // 0-100
	isMuted: boolean;
	disabled?: boolean;
	onVolumeChange: (volume: number) => void;
	onMuteToggle: (unmuted: boolean) => void;
}

export default function Volume({
	volume,
	isMuted,
	disabled,
	onVolumeChange,
	onMuteToggle,
}: VolumeProps) {
	return (
		<div className={styles.volumeGroup}>
			<label className={styles.muteToggle} aria-label="Mute toggle">
				<input
					type="checkbox"
					checked={!isMuted}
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
