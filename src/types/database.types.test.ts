// Tests that each table of the code with a row per value of an enum of the database (Constants.public.Enums, which
// npm run db:types writes) has a row for every value, and no row for a value the enum does not have. A migration that
// adds a value would otherwise leave its word or icon empty on the screen, and nothing else says so.

import { existsSync, readFileSync } from 'node:fs';

import ts from 'typescript';
import { expect, it } from 'vitest';

import { Constants } from './database.types';

type EnumName = keyof typeof Constants.public.Enums;

// file: Where the table stands, from the project's folder. It is read as it is written, so a table that only its own
// file uses is read too.
// table: The name of the table there: a const object with a key for each value.
// enumName: The enum of the database its keys are the values of.
const TABLES: { file: string; table: string; enumName: EnumName }[] = [
	{ file: 'src/lib/ranksAndRoles.js', table: 'RANK_LABELS', enumName: 'member_rank' },
	{ file: 'src/lib/ranksAndRoles.js', table: 'ACCESS_LABELS', enumName: 'access' },
	{ file: 'src/materials/contentBlocks/EventTimeline/EventTimeline.jsx', table: 'FILTER_LABELS', enumName: 'event_kind' },
	{ file: 'src/modules/access/pages/RolePage/RolePage.jsx', table: 'CHOICE_LABELS', enumName: 'access' },
	{ file: 'src/modules/access/pages/RolePage/RolePage.jsx', table: 'LEVEL_ICONS', enumName: 'access' },
	{ file: 'src/modules/cons/components/ConventionDialog/ConventionMarkField/ConventionMarkField.jsx', table: 'COLOUR_NAMES', enumName: 'convention_colour' },
	{ file: 'src/modules/cons/components/ConventionPracticalEditor/PracticalIconDialog.jsx', table: 'ICON_LABELS', enumName: 'practical_part_icon' },
	{ file: 'src/modules/events/lib/eventKinds.js', table: 'EVENT_KIND_LABELS', enumName: 'event_kind' },
	{ file: 'src/modules/events/lib/eventKinds.js', table: 'EVENT_KIND_ICONS', enumName: 'event_kind' },
	{ file: 'src/modules/events/pages/EventPage/SignUpList/SignUpList.jsx', table: 'STATUS_LABELS', enumName: 'signup_status' },
	{ file: 'src/modules/members/lib/linkKinds.js', table: 'LINK_KIND_LABELS', enumName: 'link_kind' },
	{ file: 'src/modules/members/pages/DossierPage/MemberLinksTab/MemberLinksTab.jsx', table: 'KIND_TONES', enumName: 'link_kind' },
	{ file: 'src/modules/money/lib/describeClaim.js', table: 'CLAIM_STATUSES', enumName: 'expense_claim_status' },
	{ file: 'src/modules/money/lib/describeCost.js', table: 'COST_CATEGORIES', enumName: 'cost_category' },
	{ file: 'src/modules/money/lib/incomeKinds.js', table: 'INCOME_KINDS', enumName: 'income_kind' },
	{ file: 'src/modules/notifications/lib/notificationKinds.js', table: 'NOTIFICATION_KINDS', enumName: 'notification_kind' },
	{ file: 'src/modules/surveys/lib/surveyAudiences.js', table: 'SURVEY_AUDIENCE_LABELS', enumName: 'survey_audience' },
];

// The keys of the const object `table` as `file` writes it, and the line it starts on; undefined when the file is not
// there, writes no such object, or writes one with a key that is not written out (a spread, a computed key).
const readTable = (file: string, table: string) => {
	const url = new URL(`../../${file}`, import.meta.url);

	if (!existsSync(url)) {
		return undefined;
	}

	const source = ts.createSourceFile(file, readFileSync(url, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('.jsx') ? ts.ScriptKind.JSX : ts.ScriptKind.JS);
	const declaration = source.statements
		.filter(ts.isVariableStatement)
		.flatMap((statement) => statement.declarationList.declarations)
		.find((each) => ts.isIdentifier(each.name) && each.name.text === table);
	const object = declaration?.initializer;

	if (!object || !ts.isObjectLiteralExpression(object)) {
		return undefined;
	}

	const keys: string[] = [];

	for (const property of object.properties) {
		if (!ts.isPropertyAssignment(property) || !(ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))) {
			return undefined;
		}

		keys.push(property.name.text);
	}

	return { keys, line: source.getLineAndCharacterOfPosition(object.getStart()).line + 1 };
};

it.each(TABLES)('$table has a row for each value of the enum $enumName', ({ file, table, enumName }) => {
	const found = readTable(file, table);
	const values: readonly string[] = Constants.public.Enums[enumName];
	const place = `${file}:${found?.line}: ${table}`;

	expect(found, `there is no ${file}, or no const ${table} = { … } with each key written out in it: write it so, or change its line in this test`).toBeDefined();
	expect.soft(values.filter((value) => !found?.keys.includes(value)), `${place} has no row for these values of the enum ${enumName}: add one for each`).toEqual([]);
	expect.soft(found?.keys.filter((key) => !values.includes(key)), `${place} has a row for these keys, which the enum ${enumName} does not have: remove them, or add the value to the enum with a migration`).toEqual([]);
});
