import { memo } from "react";
import styles from "./styles.module.css";

interface ButtonProps {
	onClick: () => void;
	disabled?: boolean;
	label?: string;
}

function Button({ onClick, disabled, label = "📺 NEXT CHANNEL" }: ButtonProps) {
	return (
		<button
			type="button"
			className={styles.nextBtn}
			onClick={onClick}
			disabled={disabled}
		>
			{label}
		</button>
	);
}

export default memo(Button);
