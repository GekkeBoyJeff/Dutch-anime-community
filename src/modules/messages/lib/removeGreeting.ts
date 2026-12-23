// What: the text of a message without the greeting it opens with on a line of its own ("Hoi Bram,").
// Why: the lists of "Formulieren" and "Mail" show the start of the newest text under the subject, where a greeting says
// nothing about what the message is about.
// Use: preview: removeGreeting(newest.text)

// A first line of at most a few words that starts with a greeting, and the empty lines after it.
const GREETING_LINE = /^\s*(?:hoi|hallo|hey|hi|beste|dag|lieve|geachte|goedemorgen|goedemiddag|goedenavond)\b[^\n]{0,40}\n+/i;

export const removeGreeting = (text: string): string => text.replace(GREETING_LINE, '');
