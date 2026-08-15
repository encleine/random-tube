import { createFileRoute } from "@tanstack/react-router";
import AdminPage from "../components/adminPage/AdminPage";

export const Route = createFileRoute("/admin")({
	component: AdminPage,
});
