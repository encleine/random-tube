import { useState } from "react";
import { useAuthStore } from "../../auth";
import Button from "../button";
import styles from "./styles.module.css";

function LoginScreen() {
	const login = useAuthStore((s) => s.login);
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [pending, setPending] = useState(false);

	const handleSubmit = async () => {
		if (!email.trim() || !password) {
			setError("email and password are required");
			return;
		}
		setPending(true);
		setError(null);
		try {
			await login(email.trim(), password);
		} catch (err) {
			setError(err instanceof Error ? err.message : "login failed");
			setPending(false);
		}
	};

	return (
		<div className={styles.admin}>
			<div className={styles.wrap}>
				<h1 className={styles.heading}>STATION ADMIN</h1>
				<p className={styles.sub}>
					restricted area — sign in with your superuser credentials.
				</p>

				<form
					className={styles.card}
					onSubmit={(e) => {
						e.preventDefault();
						void handleSubmit();
					}}
				>
					<label className={styles.field}>
						<span className={styles.fieldLabel}>EMAIL</span>
						<input
							className={styles.input}
							type="email"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							placeholder="admin@example.com"
							autoComplete="username"
						/>
					</label>

					<label className={styles.field}>
						<span className={styles.fieldLabel}>PASSWORD</span>
						<input
							className={styles.input}
							type="password"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							placeholder="••••••••"
							autoComplete="current-password"
						/>
					</label>

					{error && <p className={styles.error}>{error}</p>}

					<Button
						label={pending ? "SIGNING IN…" : "SIGN IN"}
						onClick={() => void handleSubmit()}
						disabled={pending}
					/>
				</form>
			</div>
		</div>
	);
}

export default LoginScreen;
