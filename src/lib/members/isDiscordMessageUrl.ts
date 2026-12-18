// What: whether an address is a link to a message in Discord, as Discord copies it ("https://discord.com/channels/…",
// also on ptb., canary. and discordapp.com).
// Why: a warn and a member link may point at the message they are about, and the database stores only such a link (its
// check has the same pattern), so "Warn geven" and "Koppeling toevoegen" say so before anything is saved.
// Use: const isWrong = url !== '' && !isDiscordMessageUrl(url);

const DISCORD_MESSAGE_URL = /^https:\/\/(ptb\.|canary\.)?discord(app)?\.com\/channels\//;

export const isDiscordMessageUrl = (url: string): boolean => DISCORD_MESSAGE_URL.test(url);
