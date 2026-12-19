import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "next-js-job-crawler",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-19",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({
        id: "28cf4ffa-8125-4808-85ac-416245773041",
        name: "it-job-crawler",
      }),
      ADMIN_ENABLED: bindings.text("false"),
      ADMIN_ACTOR: bindings.text("admin"),
    },
  }),
});
