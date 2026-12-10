// The signed-in member's session: reading it, following it, signing in with Discord or with a test account, and
// copying the rank from Discord after signing in. The session is kept in the browser, so the static site and the
// dashboard read it without asking a server; Supabase Auth checks every sign-in.

import type { Session } from '@supabase/supabase-js';

import { getSupabase } from '@/data/supabase';

// The session as the browser keeps it; asks no server. "Ik ga" on an event's page uses it to choose between the
// sign-up and "Inloggen", and "Inloggen" to continue at once when someone is signed in already.
export const getSession = () => getSupabase().auth.getSession();

// Calls back with the session every time it changes, such as right after coming back from Discord. Gives the listener,
// to unsubscribe when the page closes.
export const followSession = (onChange: (session: Session | null) => void) => getSupabase().auth.onAuthStateChange(
	(_event, session) => onChange(session),
);

// "Inloggen met Discord": Discord asks for permission and sends the member back to redirectTo. Supabase sends them
// back to that address only when it is listed under the project's allowed redirect URLs (Authentication › URL
// Configuration, or config.toml locally); any other address falls back to its Site URL.
export const signInWithDiscord = (redirectTo: string) => getSupabase().auth.signInWithOAuth({
	provider: 'discord',
	options: { redirectTo },
});

// "Inloggen als testaccount", only in `next dev` on localhost: a test account of the test project signs in with its
// e-mail address and password.
export const signInWithPassword = (email: string, password: string) => getSupabase().auth.signInWithPassword({
	email,
	password,
});

// Copies the member's rank from Discord (the Edge Function discord-sync). invoke() sends the session token along, so
// the function knows who is asking.
export const syncDiscordRank = () => getSupabase().functions.invoke('discord-sync');
