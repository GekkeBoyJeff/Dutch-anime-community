// The pictures from the web a mail shows: mail-sync keeps the first MAX_WEB_PICTURES whose address matches WEB_PREFIX,
// and mail-image fetches none but those.

export const WEB_PREFIX = /^https:/i;

// Each is a call of mail-image when the mail is opened, so a mail cannot make the dashboard fetch hundreds.
export const MAX_WEB_PICTURES = 30;
