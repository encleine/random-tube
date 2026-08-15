import { memo } from "react";
import { useTvStore } from "../../store";
import styles from "./styles.module.css";

function Header() {
	const channel = useTvStore((s) => s.channel);
	const readout = `CH ${String(channel).padStart(2, "0")}`;

	return (
		<div className={styles.headerRow}>
			<div className={styles.logo}>CH-∞</div>
			<div className={styles.channelReadout}>{readout}</div>
		</div>
	);
}

export default memo(Header);
