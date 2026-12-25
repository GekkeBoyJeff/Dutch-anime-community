// What: the address and keys of the local Supabase, and SQL on its database as the owner.
// Why: the route tests make their own members and pages, past every rule in the database. So this only ever reaches this
// computer: it stops on any other address, and `--local` leaves the CLI no other database.
// Use: const { url, publishableKey, secretKey } = readLocalSupabase(); and
// const [member] = queryDatabase<{ id: number }>(`select id from public.members where discord_handle = ${quote(handle)}`);

import { execFileSync } from 'node:child_process';

type LocalSupabase = {
	url: string;
	publishableKey: string;
	secretKey: string;
};

export const readLocalSupabase = (): LocalSupabase => {
	const status = JSON.parse(execFileSync('supabase', ['status', '-o', 'json'], {
		encoding: 'utf8',
		stdio: ['ignore', 'pipe', 'ignore'],
	})) as Record<string, string | undefined>;
	const url = status.API_URL ?? '';
	const publishableKey = status.PUBLISHABLE_KEY ?? status.ANON_KEY;
	const secretKey = status.SECRET_KEY ?? status.SERVICE_ROLE_KEY;

	if (!['127.0.0.1', 'localhost'].includes(new URL(url).hostname) || !publishableKey || !secretKey) {
		throw new Error('The route tests need the local Supabase: run `supabase start`.');
	}

	return {
		url,
		publishableKey,
		secretKey,
	};
};

// A text as SQL writes it.
export const quote = (text: string): string => `'${text.replaceAll("'", "''")}'`;

// The rows a statement gives, as the owner of the database: not even the secret key may write to every table.
export const queryDatabase = <TRow>(sql: string): TRow[] => {
	const answer = execFileSync('supabase', ['db', 'query', '--local', '-o', 'json', sql], {
		encoding: 'utf8',
		stdio: ['ignore', 'pipe', 'pipe'],
	});

	// A statement that returns no rows answers with a line such as "UPDATE 1".
	if (!/^\s*[[{]/.test(answer)) {
		return [];
	}

	// The CLI gives a list of rows or, depending on where it runs, an object with a warning around that list.
	const result = JSON.parse(answer) as TRow[] | { rows: TRow[] };

	return Array.isArray(result) ? result : result.rows;
};
