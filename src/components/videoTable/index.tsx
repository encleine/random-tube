import { memo } from "react";
import type { Video } from "../../store";
import styles from "./styles.module.css";

interface VideoTableProps {
	items: Video[];
	startIndex: number;
	onEdit: (video: Video) => void;
	onDelete: (video: Video) => void;
	deletePending: boolean;
}

function VideoTable({
	items,
	startIndex,
	onEdit,
	onDelete,
	deletePending,
}: VideoTableProps) {
	return (
		<table className={styles.table}>
			<thead>
				<tr>
					<th className={styles.th}>#</th>
					<th className={styles.th}>LABEL</th>
					<th className={styles.th}>VIDEO ID</th>
					<th className={styles.th} />
				</tr>
			</thead>
			<tbody>
				{items.map((video, i) => (
					<tr key={video.id} className={styles.row}>
						<td className={styles.td}>{startIndex + i}</td>
						<td className={styles.td}>{video.label}</td>
						<td className={styles.td}>
							<code className={styles.code}>{video.id}</code>
						</td>
						<td className={styles.td}>
							<div className={styles.rowActions}>
								<button
									type="button"
									className={styles.actionBtn}
									onClick={() => onEdit(video)}
								>
									EDIT
								</button>
								<button
									type="button"
									className={`${styles.actionBtn} ${styles.danger}`}
									onClick={() => onDelete(video)}
									disabled={deletePending}
								>
									DELETE
								</button>
							</div>
						</td>
					</tr>
				))}
			</tbody>
		</table>
	);
}

export default memo(VideoTable);
