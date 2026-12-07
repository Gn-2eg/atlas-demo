// Standalone single-file build support. When the app is bundled into one HTML
// file there is no server, so public/ assets are either inlined or hidden.
export const STANDALONE = String((import.meta as any).env?.VITE_STANDALONE) === 'true';

export const assetUrl = (url: string): string =>
  ((globalThis as any).__ATLAS_ASSETS__?.[url] as string | undefined) ?? url;
