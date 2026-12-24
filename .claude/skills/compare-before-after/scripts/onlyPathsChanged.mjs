// What: proves that a move changed only paths. It compares the working tree of a repository with a base and lists every
// renamed file with its similarity, and for every renamed or changed file each changed line, classified:
//   import         an import or export ... from line (also `} from '...'`, `@use`, `@forward`, `import('...')`), whose
//                  path now names the moved file;
//   import moved   that import, put elsewhere among the imports (ESLint's import/order sorts it into a group);
//   blank line     a blank line inside the import block (ESLint puts one between two groups of imports);
//   stylesheet list a path in src/design-system/globalStyles.ts or dashboardStyles.ts, in the same place in the list;
//   config         a path in a config file (json, yaml, *.config.*, .storybook, .github, .claude, scripts);
//   comment or text a path in a comment, or in a document (md, mdx);
//   TO LOOK AT     an import whose path did not change, put elsewhere among the other imports whose path did not
//                  change: no move explains it, and the build then orders the code of that page otherwise;
//   SOMETHING ELSE everything else: a line that changed more than a path, a path that now names another file than the
//                  moved one, a path that names nothing, an import that moved in a stylesheet list or is a stylesheet,
//                  a new or deleted file without a rename partner.
// It also searches every file of the working tree for a path that still names an old place.
// Why: a move of a folder must touch only paths and import lines. A plain `git diff -M` shows the lines but not whether
// each is only a path.
// How: git sees a move only once the new files are in an index. This builds a temporary index from the working tree
// (GIT_INDEX_FILE, removed afterwards), so it works before anything is committed and never touches the real index, and
// compares it with the base: the last commit, or where the branch left the base it is given, so it also works after a
// commit and in a pull request. Every path in a line is resolved to the file it names (`@/` is src/, `./` is the file's
// own folder, an extension may be left out); on the old side that file is then followed to where it moved. A line that
// is equal after that changed only a path that follows the move. An import over several lines counts as one line.
// Use: node onlyPathsChanged.mjs [<base>]   from the repository folder; <base> is a commit or a branch (default HEAD)
//      Exit code 0: only paths changed. 1: not proven: something else changed, an import moved that no rename explains,
//      or nothing was renamed. 2: wrong use.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [base = 'HEAD', ...rest] = process.argv.slice(2);
if (rest.length > 0) {
	console.error('Use: node onlyPathsChanged.mjs [<base>]   (from the repository folder; a commit or a branch, default HEAD)');
	process.exit(2);
}
const stopWith = (problem) => {
	console.error(problem);
	process.exit(2);
};
// git names every file from the root of the repository, wherever in it the script runs.
const findRoot = () => {
	try {
		return execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
	} catch (error) {
		return stopWith(`Not in a git repository: ${error.message}`);
	}
};
const repo = findRoot();
const tempFolder = mkdtempSync(path.join(process.env.TMPDIR ?? tmpdir(), 'only-paths-'));
const indexFile = path.join(tempFolder, 'index');

// Every git call uses the temporary index, so the real one is never read or written.
const git = (args) => execFileSync('git', args, {
	cwd: repo,
	encoding: 'utf8',
	maxBuffer: 1 << 30,
	env: { ...process.env, GIT_INDEX_FILE: indexFile },
});

const STYLESHEET_LISTS = new Set(['src/design-system/globalStyles.ts', 'src/design-system/dashboardStyles.ts']);
const CODE = /\.(?:ts|tsx|js|jsx|mjs|cjs)$/;
const DOCUMENT = /\.(?:md|mdx|txt)$/;
const CONFIG = /(?:\.(?:json|ya?ml|toml)$|(?:^|\/)[^/]*\.config\.[^/]+$|^(?:\.storybook|\.github|\.claude|scripts)\/)/;
const EXTENSIONS = ['', '.ts', '.tsx', '.js', '.mjs', '.jsx', '.scss', '.css', '.json', '.md', '.mdx', '/index.ts', '/index.tsx', '/index.js'];
// A path in a comment or a text may start below src/ ("modules/members/...") or below src/modules/ ("members/...").
const PREFIXES = ['', 'src/', 'src/modules/'];

// The first line of an import or export over several lines, and its last: `import {` … `} from '…';`.
const STATEMENT_START = /^\s*(?:import|export)\b[^'"]*\{[^}'"]*$/;
const STATEMENT_END = /^\s*\}\s*from\s*['"]/;
const IMPORT = /^\s*(?:import\s.*\sfrom\s|import\s*['"]|export\s.*\sfrom\s|\}\s*from\s|@use\s|@forward\s|@import\s)|\b(?:import|require|vi\.mock|vi\.importActual)\(\s*['"]/;
const SIDE_EFFECT_IMPORT = /^\s*(?:import\s*['"]|@use\s|@forward\s|@import\s)/;
const COMMENT = /^\s*(?:\/\/|\/\*|\*|\{\s*\/\*|#|<!--)/;
const QUOTED_PATH = /(['"`])([^'"`\s]*\/[^'"`\s]*)\1/g;
const BARE_PATH = /[^\s'"`()<>,;:[\]]+\/[^\s'"`()<>,;:[\]]*/g;

// The commit to compare with is where the branch left the base, as a pull request compares, so a base that moved on
// since does not count as a change here. The temporary index then gets the working tree: HEAD and every change on it.
const findBaseAndReadWorkingTree = () => {
	try {
		const commit = git(['merge-base', base, 'HEAD']).trim();
		git(['read-tree', 'HEAD']);
		git(['add', '-A']);
		return commit;
	} catch (error) {
		rmSync(tempFolder, { recursive: true, force: true });
		return stopWith(`git failed in ${repo}: ${error.message}`);
	}
};
const baseCommit = findBaseAndReadWorkingTree();

const show = (spec) => git(['show', spec]);
const oldFiles = new Set(git(['ls-tree', '-r', '--name-only', '-z', baseCommit]).split('\0').filter(Boolean));
const newFiles = new Set(git(['ls-files', '-z']).split('\0').filter(Boolean));
const foldersOf = (files) => {
	const folders = new Set();
	for (const file of files) {
		for (let folder = path.posix.dirname(file); folder !== '.'; folder = path.posix.dirname(folder)) {
			folders.add(folder);
		}
	}
	return folders;
};
const oldFolders = foldersOf(oldFiles);
const newFolders = foldersOf(newFiles);

// The changes, with renames: R<similarity> old new, M file, A file, D file, T file.
const fields = git(['diff', '--cached', '-M', baseCommit, '--name-status', '-z']).split('\0').filter(Boolean);
const changes = [];
for (let index = 0; index < fields.length;) {
	const status = fields[index];
	if (status.startsWith('R') || status.startsWith('C')) {
		changes.push({ kind: status[0], similarity: Number(status.slice(1)), from: fields[index + 1], to: fields[index + 2] });
		index += 3;
	} else {
		changes.push({ kind: status[0], from: fields[index + 1], to: fields[index + 1] });
		index += 2;
	}
}

const moves = new Map(changes.filter((change) => change.kind === 'R').map((change) => [change.from, change.to]));

// A folder moved when every file in it moved, all to one new folder with the same path inside it.
const folderMoves = new Map();
for (const folder of oldFolders) {
	const inside = [...oldFiles].filter((file) => file.startsWith(`${folder}/`));
	const targets = new Set(inside.map((file) => {
		const target = moves.get(file);
		const rest = file.slice(folder.length);
		return target?.endsWith(rest) ? target.slice(0, -rest.length) : null;
	}));
	if (!targets.has(null) && targets.size === 1) {
		folderMoves.set(folder, [...targets][0]);
	}
}

// The file or folder a path names on one side, or null when it names nothing there.
const findFile = (anchor, files, folders) => {
	for (const prefix of PREFIXES) {
		for (const extension of EXTENSIONS) {
			if (files.has(prefix + anchor + extension)) {
				return prefix + anchor + extension;
			}
		}
		// A Sass partial: `@use './tokens'` reads _tokens.scss.
		const partial = path.posix.join(path.posix.dirname(prefix + anchor), `_${path.posix.basename(anchor)}.scss`);
		if (files.has(partial)) {
			return partial;
		}
		if (folders.has(prefix + anchor.replace(/\/$/, ''))) {
			return `${prefix}${anchor.replace(/\/$/, '')}/`;
		}
	}
	return null;
};

const anchorOf = (token, file) => {
	if (token.startsWith('@/')) {
		return `src/${token.slice(2)}`;
	}
	if (token.startsWith('./') || token.startsWith('../')) {
		return path.posix.normalize(path.posix.join(path.posix.dirname(file), token));
	}
	return token;
};

const followMove = (found) => {
	if (found.endsWith('/')) {
		const folder = found.slice(0, -1);
		return `${folderMoves.get(folder) ?? folder}/`;
	}
	return moves.get(found) ?? found;
};

// What a path stands for: the file it names, or the path itself. The side is 'new', 'old' (the file followed to where it
// is now) or 'unmoved' (the old side, where the file was).
const resolveToken = (token, file, side) => {
	const anchor = anchorOf(token.replace(/[.,]+$/, ''), file);
	const found = side === 'new' ? findFile(anchor, newFiles, newFolders) : findFile(anchor, oldFiles, oldFolders);
	if (!found) {
		return `<names nothing: ${anchor}>`;
	}
	return `<${side === 'old' ? followMove(found) : found}>`;
};

const isText = (line, file) => DOCUMENT.test(file) || COMMENT.test(line);

// In code only a quoted path counts, so `width/2` stays what it is; in a comment or a text every word with a slash.
const normalize = (line, file, side) => {
	if (isText(line, file)) {
		return line.replace(BARE_PATH, (token) => resolveToken(token, file, side));
	}
	return line.replace(QUOTED_PATH, (_, quote, token) => `${quote}${resolveToken(token, file, side)}${quote}`);
};

// Whether a line of the old side names a file or a folder that moved.
const namesMovedFile = (line, file) => normalize(line, file, 'old') !== normalize(line, file, 'unmoved');

// The lines of a file, each with its number, an import or export over several lines joined into one.
const readLines = (text) => {
	const lines = text.split('\n');
	const joined = [];
	for (let index = 0; index < lines.length; index += 1) {
		const close = STATEMENT_START.test(lines[index]) ? lines.findIndex((line, at) => at > index && line.includes('}')) : -1;
		const last = close >= 0 && STATEMENT_END.test(lines[close]) ? close : index;
		joined.push({ number: index + 1, text: lines.slice(index, last + 1).join(' ') });
		index = last;
	}
	return joined;
};

// The longest list of lines both sides share in the same order (compared with their paths resolved): [oldIndex,
// newIndex] pairs. It keeps first of all the most lines that stayed exactly as they were, and then the most lines whose
// path follows the move: when imports whose path changed are sorted into another place, it is they that moved, not
// the imports they passed.
const commonLines = (before, after, exactBefore, exactAfter) => {
	let start = 0;
	while (start < before.length && start < after.length && before[start] === after[start]) {
		start += 1;
	}
	let end = 0;
	while (end < before.length - start && end < after.length - start
		&& before[before.length - 1 - end] === after[after.length - 1 - end]) {
		end += 1;
	}
	const middleBefore = before.slice(start, before.length - end);
	const middleAfter = after.slice(start, after.length - end);
	// A line that stayed exactly as it was is worth more than all lines whose path changed together.
	const exactWorth = middleBefore.length + middleAfter.length + 1;
	const worth = (i, j) => {
		if (middleBefore[i] !== middleAfter[j]) {
			return 0;
		}
		return exactBefore[start + i] === exactAfter[start + j] ? exactWorth : 1;
	};
	const width = middleAfter.length + 1;
	const table = new Uint32Array((middleBefore.length + 1) * width);
	for (let i = middleBefore.length - 1; i >= 0; i -= 1) {
		for (let j = middleAfter.length - 1; j >= 0; j -= 1) {
			const shared = worth(i, j) > 0 ? table[(i + 1) * width + j + 1] + worth(i, j) : 0;
			table[i * width + j] = Math.max(shared, table[(i + 1) * width + j], table[i * width + j + 1]);
		}
	}
	const pairs = [];
	for (let k = 0; k < start; k += 1) {
		pairs.push([k, k]);
	}
	for (let i = 0, j = 0; i < middleBefore.length && j < middleAfter.length;) {
		if (worth(i, j) > 0 && table[i * width + j] === table[(i + 1) * width + j + 1] + worth(i, j)) {
			pairs.push([start + i, start + j]);
			i += 1;
			j += 1;
		} else if (table[(i + 1) * width + j] >= table[i * width + j + 1]) {
			i += 1;
		} else {
			j += 1;
		}
	}
	for (let k = 0; k < end; k += 1) {
		pairs.push([before.length - end + k, after.length - end + k]);
	}
	return pairs;
};

const lastImportLine = (lines) => {
	let last = -1;
	lines.forEach((line, index) => {
		if (IMPORT.test(line) && !/\bimport\(|\brequire\(|vi\./.test(line)) {
			last = index;
		}
	});
	return last;
};

const kindOfPathLine = (line, file) => {
	if (STYLESHEET_LISTS.has(file)) {
		return 'stylesheet list';
	}
	if (IMPORT.test(line)) {
		return 'import';
	}
	if (isText(line, file)) {
		return 'comment or text';
	}
	if (CONFIG.test(file)) {
		return 'config';
	}
	return null;
};

const report = { renamed: [], files: [], somethingElse: [], toLookAt: [], counts: {} };
const count = (kind) => {
	report.counts[kind] = (report.counts[kind] ?? 0) + 1;
};

for (const change of changes) {
	if (change.kind === 'R') {
		report.renamed.push(change);
	}
	if (change.kind !== 'R' && change.kind !== 'M') {
		const what = { A: 'a new file without a rename partner', D: 'a deleted file without a rename partner' }[change.kind]
			?? `a change of kind ${change.kind}`;
		report.somethingElse.push(`${change.to}: ${what}`);
		count('SOMETHING ELSE');
		continue;
	}

	const before = show(`${baseCommit}:${change.from}`);
	const after = show(`:${change.to}`);
	if (before.includes('\0') || after.includes('\0')) {
		if (before !== after) {
			report.somethingElse.push(`${change.to}: a binary file with other content`);
			count('SOMETHING ELSE');
		}
		continue;
	}
	const beforeStatements = readLines(before);
	const afterStatements = readLines(after);
	const beforeLines = beforeStatements.map((line) => line.text);
	const afterLines = afterStatements.map((line) => line.text);
	const numberBefore = (i) => beforeStatements[i].number;
	const numberAfter = (j) => afterStatements[j].number;
	const pairs = commonLines(
		beforeLines.map((line) => normalize(line, change.from, 'old')),
		afterLines.map((line) => normalize(line, change.to, 'new')),
		beforeLines,
		afterLines,
	);

	const lines = [];
	const matchedBefore = new Set(pairs.map(([i]) => i));
	const matchedAfter = new Set(pairs.map(([, j]) => j));
	for (const [i, j] of pairs) {
		if (beforeLines[i] === afterLines[j]) {
			continue;
		}
		const kind = kindOfPathLine(afterLines[j], change.to);
		lines.push({ kind: kind ?? 'SOMETHING ELSE', before: [numberBefore(i), beforeLines[i]], after: [numberAfter(j), afterLines[j]],
			why: kind ? '' : 'a path in code that is not an import' });
	}

	// What is left on each side did not stay in its place. An import that only moved within the imports, a blank line in
	// the imports, or nothing else.
	const leftBefore = beforeLines.map((line, i) => [i, line]).filter(([i]) => !matchedBefore.has(i));
	const leftAfter = afterLines.map((line, j) => [j, line]).filter(([j]) => !matchedAfter.has(j));
	const importEndBefore = lastImportLine(beforeLines);
	const importEndAfter = lastImportLine(afterLines);
	for (const [i, line] of leftBefore) {
		const normal = normalize(line, change.from, 'old');
		const partner = leftAfter.findIndex(([j, other]) => normalize(other, change.to, 'new') === normal
			&& !lines.some((entry) => entry.after?.[0] === numberAfter(j)));
		if (line.trim() === '' && i <= importEndBefore) {
			lines.push({ kind: 'blank line', before: [numberBefore(i), line] });
		} else if (partner >= 0 && i <= importEndBefore && leftAfter[partner][0] <= importEndAfter && IMPORT.test(line)
			&& CODE.test(change.to) && !STYLESHEET_LISTS.has(change.to) && !SIDE_EFFECT_IMPORT.test(line)) {
			const [j, other] = leftAfter[partner];
			const where = { before: [numberBefore(i), line], after: [numberAfter(j), other] };
			if (line !== other && namesMovedFile(line, change.from)) {
				lines.push({ kind: 'import moved', ...where, why: 'and its path follows the move' });
			} else {
				lines.push({ kind: 'TO LOOK AT', ...where,
					why: line === other ? 'an import whose path did not change moved' : 'an import moved, and it names nothing that moved' });
			}
		} else {
			let why = 'changed more than a path that follows the move';
			if (partner >= 0) {
				why = STYLESHEET_LISTS.has(change.to) ? 'the order of the stylesheet list changed' : 'a line that moved';
			} else if (normal.includes('<names nothing')) {
				why = 'a path that names nothing';
			}
			lines.push({ kind: 'SOMETHING ELSE', before: [numberBefore(i), line], why });
		}
	}
	for (const [j, line] of leftAfter) {
		if (lines.some((entry) => entry.after?.[0] === numberAfter(j))) {
			continue;
		}
		if (line.trim() === '' && j <= importEndAfter) {
			lines.push({ kind: 'blank line', after: [numberAfter(j), line] });
		} else {
			const why = normalize(line, change.to, 'new').includes('<names nothing')
				? 'a path that names nothing'
				: 'changed more than a path that follows the move';
			lines.push({ kind: 'SOMETHING ELSE', after: [numberAfter(j), line], why });
		}
	}

	lines.sort((a, b) => (a.before?.[0] ?? a.after[0]) - (b.before?.[0] ?? b.after[0]));
	for (const entry of lines) {
		count(entry.kind);
		const where = [entry.before && `-${entry.before[0]}: ${entry.before[1]}`, entry.after && `+${entry.after[0]}: ${entry.after[1]}`]
			.filter(Boolean)
			.join('\n      ');
		if (entry.kind === 'SOMETHING ELSE') {
			report.somethingElse.push(`${change.to} (${entry.why}):\n      ${where}`);
		} else if (entry.kind === 'TO LOOK AT') {
			report.toLookAt.push(`${change.to} (${entry.why}):\n      ${where}`);
		}
	}
	if (lines.length > 0 || change.kind === 'R') {
		report.files.push({ change, lines });
	}
}

// A file that still names an old place, also when it did not change itself.
const oldPlaces = new Set();
for (const [from] of moves) {
	oldPlaces.add(from.replace(/\.[^./]+$/, ''));
}
for (const [folder] of folderMoves) {
	oldPlaces.add(folder);
}
const staleHits = new Map();
for (const place of [...oldPlaces].sort()) {
	// The shortest form a path to it can take in this project: below src/modules/, or below src/.
	const needle = place.replace(/^src\/modules\//, '').replace(/^src\//, '');
	let hits = '';
	try {
		hits = git(['grep', '--cached', '-n', '-F', '-I', '-e', needle]);
	} catch {
		hits = '';
	}
	for (const hit of hits.split('\n').filter(Boolean)) {
		// Only where the old path ends at the name: not MemberOverviewTabs or MemberOverviewTab2.
		const text = hit.slice(hit.indexOf(':', hit.indexOf(':') + 1) + 1);
		const pattern = new RegExp(`${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`);
		if (pattern.test(text) && !staleHits.has(hit)) {
			staleHits.set(hit, place);
		}
	}
}
const stale = [...staleHits].map(([hit, place]) => `${hit}   (names ${place}, which moved)`);

rmSync(tempFolder, { recursive: true, force: true });

console.log(`Repository: ${repo}`);
console.log(`Compared with: ${base} (${baseCommit.slice(0, 12)}), against the working tree`);
console.log(`\nRenamed (${report.renamed.length}):`);
for (const change of report.renamed) {
	console.log(`  ${String(change.similarity).padStart(3)}%  ${change.from}\n        -> ${change.to}`);
}
console.log('\nChanged lines:');
for (const { change, lines } of report.files) {
	const title = change.kind === 'R' ? `${change.to} (renamed, ${change.similarity}%)` : `${change.to} (changed)`;
	console.log(`  ${title}: ${lines.length === 0 ? 'no changed lines' : `${lines.length} changed line(s)`}`);
	for (const entry of lines) {
		console.log(`    [${entry.kind}]${entry.why ? ` ${entry.why}` : ''}`);
		if (entry.before) {
			console.log(`      -${entry.before[0]}: ${entry.before[1]}`);
		}
		if (entry.after) {
			console.log(`      +${entry.after[0]}: ${entry.after[1]}`);
		}
	}
}
console.log('\nCount per kind:');
for (const [kind, total] of Object.entries(report.counts).sort()) {
	console.log(`  ${kind}: ${total}`);
}
console.log(`\nStill names an old place (${stale.length}):`);
for (const hit of stale) {
	console.log(`  ${hit}`);
}

if (report.toLookAt.length > 0) {
	console.log(`\nTO LOOK AT (${report.toLookAt.length}): no rename explains these, and the build orders that code otherwise`);
	for (const item of report.toLookAt) {
		console.log(`  ${item}`);
	}
}
if (report.somethingElse.length > 0 || stale.length > 0) {
	console.log(`\nSOMETHING ELSE (${report.somethingElse.length + stale.length}):`);
	for (const item of [...report.somethingElse, ...stale]) {
		console.log(`  ${item}`);
	}
	console.log('\nRESULT: NOT ONLY PATHS');
	process.exit(1);
}
if (report.renamed.length === 0) {
	console.log(`\nRESULT: NOTHING RENAMED: ${base} and the working tree have no move to check`);
	process.exit(1);
}
if (report.toLookAt.length > 0) {
	console.log('\nRESULT: ONLY PATHS, BUT LOOK AT THE IMPORTS ABOVE');
	process.exit(1);
}
console.log('\nRESULT: ONLY PATHS');
