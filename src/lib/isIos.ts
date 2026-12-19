// What: whether this is an iPhone or iPad. An iPad says it is a Mac, but a Mac has no touch screen.
// Why: an iPhone gives notifications only to the app on the home screen, and that app shares nothing with Safari, so what
// we say about notifications and signing in differs there.
// Use: if (isIos()) { … }, only in the browser.
export const isIos = (): boolean => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);
