import { bindings, defineConfig, exports } from "cf/config";

export default defineConfig({
  accountId: "56c96daf3a8081bb4dfe5cc804830f33",
  worker: {
    name: "systemdesigner-api",
    entrypoint: "./src/index.js",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    domains: ["api.systemdesigner.io"],
    exports: {
      SystemDesignerApi: exports.durableObject({ storage: "sqlite" }),
    },
    env: {
      API_DO: bindings.durableObject({ worker: "systemdesigner-api", exportName: "SystemDesignerApi" }),
      SESSION_SECRET: bindings.secret(),
      GOOGLE_CLIENT_ID: bindings.secret(),
      GITHUB_CLIENT_ID: bindings.secret(),
      GITHUB_CLIENT_SECRET: bindings.secret(),
      KLAVIYO_API_KEY: bindings.secret(),
    },
  },
});
