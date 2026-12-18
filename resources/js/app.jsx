import { createInertiaApp } from "@inertiajs/react";
import { createRoot, hydrateRoot } from "react-dom/client";
import Layout from "./Layouts/Layout";

const appName = import.meta.env.VITE_APP_NAME || "Laravel";

createInertiaApp({
    setup({ el, App, props }) {
        if (el) {
            // Hydrate only when the server actually rendered markup (SSR on);
            // otherwise mount fresh, which avoids a hydration-mismatch re-render.
            if (el.hasChildNodes()) {
                hydrateRoot(el, <App {...props} />);
            } else {
                createRoot(el).render(<App {...props} />);
            }
        }
        return <App {...props} />;
    },
    title: (title) => (title ? `${title} - ${appName}` : appName),
    progress: {
        color: "#4B5563",
    },
    layout: () => Layout,
});
