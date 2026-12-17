import posthog from "posthog-js"

// Leave missing tokens unset and leave the client uninitialized rather than passing an empty or placeholder key.
const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim()
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || "https://us.i.posthog.com"

if (token) {
  posthog.init(token, {
    // Static export has no server to proxy through, so events go straight to PostHog (allowed by the CSP in public/_headers).
    api_host: host,
    ui_host: host.includes("eu.") ? "https://eu.posthog.com" : "https://us.posthog.com", // The PostHog app for your region
    defaults: "2026-08-30",
    // Enables capturing unhandled exceptions via Error Tracking
    capture_exceptions: true,
    debug: process.env.NODE_ENV === "development",
    // Only records sent through posthog.logger are exported; console output is not captured.
    logs: {
      serviceName: "ringosec-site",
      environment: process.env.NODE_ENV,
    },
  })
  posthog.logger?.info("site_loaded", { path: window.location.pathname })
} else if (process.env.NODE_ENV === "development") {
  console.error("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured")
}
