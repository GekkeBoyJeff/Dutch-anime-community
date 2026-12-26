// What: writes supabase/database/, the database as it is now: one file per table (with its rules), per function and per type,
// and one each for the stored files (storage.sql) and for what runs by itself at a set time (jobs.sql).
// Why: the migrations say what changed, step by step; to know how a function works now you had to find the last of them.
// These files are only to read: a change is still a migration, and the checks refuse files that no longer match.
// Use: GitHub runs it on a pull request with a migration. Yourself: npm run db:files, with the local database running.

import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FOLDER = 'supabase/database';

// The first line of every file here, so whoever opens one knows where a change goes instead.
const MARKER = '-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).';

const runSupabase = (args) => execFileSync('supabase', args, {
	encoding: 'utf8',
	stdio: ['ignore', 'pipe', 'pipe'],
});

// The rows of a query on the local database. The CLI gives a list or, depending on where it runs, an object around it.
const readRows = (sql) => {
	const answer = JSON.parse(runSupabase(['db', 'query', '--local', '-o', 'json', sql]));

	return Array.isArray(answer) ? answer : answer.rows;
};

// The tables, functions and types, as the Supabase CLI writes them.
runSupabase(['db', 'schema', 'declarative', 'generate', '--local', '--overwrite']);

// The CLI writes a table's indexes in an order that differs per computer, so they are put in order of their name.
const isIndex = (part) => /^CREATE (UNIQUE )?INDEX /.test(part);

const sortIndexes = (sql) => {
	const parts = sql.split('\n\n');
	const indexes = parts.filter(isIndex).sort();

	return parts.map((part) => (isIndex(part) ? indexes.shift() : part)).join('\n\n');
};

// When a role has several rights on the same columns, the CLI writes `GRANT INSERT, UPDATE (a, b)`, which in SQL gives
// the INSERT on the whole table. The database gives each on those columns only: `GRANT INSERT (a, b), UPDATE (a, b)`.
const giveEachRightItsColumns = (sql) => sql.replace(
	/^GRANT ((?:[A-Z]+,\s+)+[A-Z]+)\s+(\([^)]*\))/gm,
	(grant, rights, columns) => `GRANT ${rights.replace(/[A-Z]+/g, (right) => `${right} ${columns}`)}`,
);

for (const file of readdirSync(FOLDER, { recursive: true })) {
	if (file.endsWith('.sql')) {
		const path = join(FOLDER, file);
		const sql = readFileSync(path, 'utf8');
		const isTable = /\/tables\/[^/]+\.sql$/.test(file);

		writeFileSync(path, `${MARKER}\n\n${isTable ? giveEachRightItsColumns(sortIndexes(sql)) : sql}`);
	}
}

// The CLI leaves out the two parts below, because they stand in schemas of Supabase itself.
const buckets = readRows(`
	select id, public, file_size_limit, array_to_string(allowed_mime_types, ', ') as kinds
	from storage.buckets order by id
`).map(({ id, public: isPublic, file_size_limit: limit, kinds }) => [
	`-- ${id}: ${isPublic ? 'anyone with the address may read it' : 'only who a rule below lets in'}`,
	`--   at most ${limit ? `${limit / 1024 / 1024} MB` : 'the size of the project'}; ${kinds || 'any kind of file'}`,
].join('\n'));

const policies = readRows(`
	select policyname, cmd, array_to_string(roles, ', ') as roles, qual, with_check
	from pg_policies where schemaname = 'storage' and tablename = 'objects' order by policyname
`).map(({ policyname, cmd, roles, qual, with_check: check }) => {
	const lines = [
		`CREATE POLICY "${policyname}" ON storage.objects`,
		`  FOR ${cmd}`,
		`  TO ${roles}`,
	];

	if (qual) {
		lines.push(`  USING (${qual})`);
	}

	if (check) {
		lines.push(`  WITH CHECK (${check})`);
	}

	return `${lines.join('\n')};`;
});

const storageParts = [
	MARKER,
	'-- The folders that hold files, and who may read, add, change or remove a file in them.',
	...buckets,
	...policies,
];

writeFileSync(`${FOLDER}/storage.sql`, `${storageParts.join('\n\n')}\n`);

const jobs = readRows('select jobname, schedule, command from cron.job order by jobname')
	.map(({ jobname, schedule, command }) => `SELECT cron.schedule('${jobname}', '${schedule}', $$${command.trim()}$$);`);

const jobParts = [
	MARKER,
	'-- What the database does by itself. The five fields are minute, hour, day, month and weekday, in UTC.',
	...jobs,
];

writeFileSync(`${FOLDER}/jobs.sql`, `${jobParts.join('\n\n')}\n`);
