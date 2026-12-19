// What: whether the site runs as the app someone put on their home screen (a PWA), not in a tab of the browser.
// Why: an iPhone gives notifications only to that app, so what we say about them differs there.
// Use: if (isInstalledApp()) { … }, only in the browser.
export const isInstalledApp = (): boolean => window.matchMedia('(display-mode: standalone)').matches;
