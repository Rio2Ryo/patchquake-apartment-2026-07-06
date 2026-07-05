/// <reference types="vite/client" />
/// <reference types="vitest" />

interface Window {
  __PATCHQUAKE__?: import('./lib/patchquake').PatchquakeDebugApi
}
