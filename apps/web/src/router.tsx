import { createRouter, createRootRoute, createRoute } from "@tanstack/react-router";
import { Layout } from "@/components/layout/Layout";
import { VerdandiPage } from "@/pages/VerdandiPage";
import { UrdPage } from "@/pages/UrdPage";
import { SkuldPage } from "@/pages/SkuldPage";
import { AlertsPage } from "@/pages/AlertsPage";
import { IntegrationsPage } from "@/pages/IntegrationsPage";

const rootRoute = createRootRoute({
  component: Layout,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: VerdandiPage,
});

const urdRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/urd",
  component: UrdPage,
});

const skuldRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/skuld",
  component: SkuldPage,
});

const alertsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/alerts",
  component: AlertsPage,
});

const integrationsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/integrations",
  component: IntegrationsPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  urdRoute,
  skuldRoute,
  alertsRoute,
  integrationsRoute,
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
