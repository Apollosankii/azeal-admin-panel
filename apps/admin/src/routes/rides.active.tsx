import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/rides/active")({
  component: () => <Navigate to="/command-center" replace />,
});
