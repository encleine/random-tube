import { memo } from "react";
import { useTvStore } from "../../store";
import Button from "../button";
import VolumeChunky from "../volumeChunky";
import styles from "./styles.module.css";

interface ControlsProps {
	onVolumeChange: (volume: number) => void;
	onMuteToggle: (unmuted: boolean) => void;
	onNext: () => void;
}

function Controls({ onVolumeChange, onMuteToggle, onNext }: ControlsProps) {
	const disabled = useTvStore((s) => !s.hasBooted);

	return (
		<div className={styles.controls}>
			<div className={styles.controlRow}>
				<div className={styles.controlsRight}>
					<VolumeChunky
						disabled={disabled}
						onVolumeChange={onVolumeChange}
						onMuteToggle={onMuteToggle}
					/>
					<Button onClick={onNext} disabled={disabled} />
				</div>
			</div>

			<div className={styles.hint}>
				starts muted, because browsers block sound-on autoplay.
				<br />
				so just unmute it yourself ah.
			</div>
		</div>
	);
}

export default memo(Controls);
