import { createFileRoute, redirect } from "@tanstack/react-router";

// import AdminPage from "../components/adminPage/AdminPage";

// Admin page disabled: there is no backend, so every admin action would
// fail. Visitors are sent home instead. To re-enable, uncomment the
// original route below and the AdminPage import above, and remove the
// redirect route.
export const Route = createFileRoute("/admin")({
	beforeLoad: () => {
		throw redirect({ to: "/", replace: true });
	},
});

// export const Route = createFileRoute("/admin")({
// 	component: AdminPage,
// });
