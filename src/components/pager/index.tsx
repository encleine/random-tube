import { memo } from "react";
import styles from "./styles.module.css";

interface PagerProps {
	page: number;
	totalPages: number;
	onPageChange: (page: number) => void;
}

type PageItem = { kind: "page" | "gap"; value: number };

function pageNumbers(current: number, total: number): PageItem[] {
	if (total <= 7) {
		return Array.from({ length: total }, (_, i) => ({
			kind: "page",
			value: i + 1,
		}));
	}

	const candidates = new Set([
		1,
		2,
		total,
		total - 1,
		current - 1,
		current,
		current + 1,
	]);
	const nums = [...candidates]
		.filter((n) => n >= 1 && n <= total)
		.sort((a, b) => a - b);

	const out: PageItem[] = [];
	let prev = 0;
	for (const n of nums) {
		if (n - prev > 1) out.push({ kind: "gap", value: n });
		out.push({ kind: "page", value: n });
		prev = n;
	}
	return out;
}

function Pager({ page, totalPages, onPageChange }: PagerProps) {
	const current = Math.min(Math.max(page, 1), totalPages);
	const items = pageNumbers(current, totalPages);

	return (
		<div className={styles.pager}>
			<button
				type="button"
				className={styles.pageBtn}
				disabled={current === 1}
				onClick={() => onPageChange(current - 1)}
			>
				{"\u2039"}
			</button>
			{items.map((item) =>
				item.kind === "gap" ? (
					<span key={`gap-${item.value}`} className={styles.pageGap}>
						…
					</span>
				) : (
					<button
						type="button"
						key={item.value}
						className={`${styles.pageBtn} ${
							item.value === current ? styles.active : ""
						}`}
						onClick={() => onPageChange(item.value)}
					>
						{item.value}
					</button>
				),
			)}
			<button
				type="button"
				className={styles.pageBtn}
				disabled={current === totalPages}
				onClick={() => onPageChange(current + 1)}
			>
				{"\u203a"}
			</button>
		</div>
	);
}

export default memo(Pager);
