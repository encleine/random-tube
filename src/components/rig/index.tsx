import type { ReactNode } from "react";
import styles from "./styles.module.css";

export default function Rig({ children }: { children: ReactNode }) {
	return <div className={styles.rig}>{children}</div>;
}
