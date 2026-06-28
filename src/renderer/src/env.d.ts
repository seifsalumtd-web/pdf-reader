/// <reference types="vite/client" />
// Re-export window.api type so the renderer has full IntelliSense
export {}
declare global {
  interface Window {
    api: import('../../types/index.js').ElectronAPI
  }
}
