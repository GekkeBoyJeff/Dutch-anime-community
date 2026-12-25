// What: lays every use of a shape in src/ beside the schema next to it (<Name>.schema.js beside <Name>.jsx): in JSX and
// in the args of the shape's stories, a name the shape does not take, a required prop that is missing and a value
// written out, in the file or in a const it imports from another file of src (story data, a list of the code), that the
// schema does not allow. It also lays each schema beside its own component (the props the component takes, which of
// them it gives a default, and where it passes the rest), checks every schema against the closed list of words in
// schemaWords.mjs (also the schema of a message beside an Edge Function), and names a shape without a schema and a file
// that imports one. A part of a subject (a component of src/modules) has no schema: of each use, only the names are
// laid beside the part, a name it does not take and, on a tag without a spread, a prop it uses as always given that is
// missing.
// Why: a schema says what a shape takes; without this, nothing says which files still use a prop after it was renamed,
// and nothing keeps a schema equal to its component. It runs the schemas (and the plain list a schema takes from beside
// its component, such as icons.js for the names of the icons), and reads every other file as it is written without
// running it, so a value that is computed (a variable, a call, a field of a row) is not checked.
// Use: npm run check (its first step), or node scripts/checkShapes.mjs from the project's folder.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { Validator } from 'jsonschema';
import ts from 'typescript';

import { resolveSourceImports } from './resolveSourceImports.mjs';
import { describeSchema, listLeftOutAttributes, listSchemaMistakes } from './schemaWords.mjs';

const SOURCE_FOLDER = resolve('src');
// The tiers of src/materials whose components are shapes; the content blocks get their schema from their editor file.
const SHAPE_TIERS = ['basics', 'components', 'forms', 'structures', 'dashboard'];
const validator = new Validator();

// 1. Node reads the schemas. A schema imports another with `@/…`, as every file of the project does, and may take a
// list from the plain file beside its component (Icon.schema.js the names of the icons from icons.js); Node learns that
// path here.
resolveSourceImports();

const files = readdirSync(SOURCE_FOLDER, { recursive: true })
	.filter((name) => /\.(jsx|js|mjs|ts)$/.test(name) && !name.endsWith('.d.ts'))
	.map((name) => join(SOURCE_FOLDER, name));
const short = (file) => relative(process.cwd(), file);
const toCamel = (name) => `${name[0].toLowerCase()}${name.slice(1)}`;
const shapeNameOf = (file) => basename(file).replace(/\.jsx$/, '');

const messages = [];
// While the options of an anyOf are tried, their messages go here first.
let trial;
const report = (file, node, text, fallback) => {
	const placed = [node, fallback].find((candidate) => candidate && candidate.pos >= 0 && candidate.getSourceFile?.());
	const line = placed ? placed.getSourceFile().getLineAndCharacterOfPosition(placed.getStart()).line + 1 : 1;

	// A value followed into the file it was imported from is named there, where it is written.
	(trial ?? messages).push({ file: short(placed ? placed.getSourceFile().fileName : file), line, text });
};

// 2. The attributes of an HTML element, read from @types/react: the names an interface such as HTMLAttributes lists,
// with those of the interfaces it extends, and any name that starts with data- or aria-. Only the names: their values
// are not checked.
const reactTypes = ts.createSourceFile('react.d.ts', readFileSync(resolve('node_modules/@types/react/index.d.ts'), 'utf8'), ts.ScriptTarget.Latest, true);
const interfaces = new Map();
const collectInterfaces = (node) => {
	if (ts.isInterfaceDeclaration(node)) {
		interfaces.set(node.name.text, [...(interfaces.get(node.name.text) ?? []), node]);
	}

	ts.forEachChild(node, collectInterfaces);
};

collectInterfaces(reactTypes);

const attributeNames = new Map();
const listAttributes = (interfaceName) => {
	if (!attributeNames.has(interfaceName)) {
		const names = new Set();

		attributeNames.set(interfaceName, names);

		for (const declaration of interfaces.get(interfaceName) ?? []) {
			declaration.members.filter((member) => member.name).forEach((member) => names.add(member.name.text ?? member.name.getText()));

			for (const type of (declaration.heritageClauses ?? []).flatMap((clause) => clause.types)) {
				listAttributes(type.expression.getText()).forEach((name) => names.add(name));
			}
		}
	}

	return attributeNames.get(interfaceName);
};
const isHtmlAttribute = (interfaceName, name) => /^(data|aria)-/.test(name) || listAttributes(interfaceName).has(name);

// 3. Every file, parsed as what its extension says, and what its imports point to.
const SCRIPT_KINDS = { '.jsx': ts.ScriptKind.JSX, '.ts': ts.ScriptKind.TS };
const scriptKindOf = (file) => SCRIPT_KINDS[extname(file)] ?? ts.ScriptKind.JS;
const sources = new Map(files.map((file) => [file, ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, scriptKindOf(file))]));
const resolveImport = (fromFile, specifier) => {
	let base;

	if (specifier.startsWith('@/')) {
		base = join(SOURCE_FOLDER, specifier.slice(2));
	} else if (specifier.startsWith('.')) {
		base = resolve(dirname(fromFile), specifier);
	} else {
		return undefined;
	}

	return [base, ...['.jsx', '.js', '.ts'].map((extension) => `${base}${extension}`)].find((candidate) => sources.has(candidate));
};

// A schema is for this check and for Storybook only: a file that imports one would bring it, and its words, into the site.
for (const [file, source] of sources) {
	if (file.endsWith('.schema.js')) {
		continue;
	}

	const visit = (node) => {
		const isImport = (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier);
		const isDynamicImport = ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0] && ts.isStringLiteral(node.arguments[0]);
		const specifier = (isImport && node.moduleSpecifier.text) || (isDynamicImport && node.arguments[0].text);

		if (specifier && /\.schema(\.js)?$/.test(specifier)) {
			report(file, node, `imports ${specifier}: only another schema imports a schema, or it ends up in the site`);
		}

		ts.forEachChild(node, visit);
	};

	visit(source);
}

// The import a name of a file comes from: its default import, or one of its named imports.
const findImport = (file, name) => sources.get(file).statements.find((statement) => ts.isImportDeclaration(statement)
	&& (statement.importClause?.name?.text === name || (statement.importClause?.namedBindings?.elements ?? []).some((element) => element.name.text === name)));

// Where an imported name of a file comes from: the file of src (undefined for a package), and the name that file exports
// it under ('default' for its default export); undefined when the name is not imported.
const findImported = (file, name) => {
	const statement = findImport(file, name);
	const element = statement?.importClause.namedBindings?.elements?.find((each) => each.name.text === name);

	return statement && { from: resolveImport(file, statement.moduleSpecifier.text), exported: element ? (element.propertyName ?? element.name).text : 'default' };
};

// The declaration a file writes at its top level under this name (`const name = …`).
const findDeclaration = (file, name) => sources.get(file).statements.filter(ts.isVariableStatement)
	.flatMap((statement) => statement.declarationList.declarations)
	.find((declaration) => ts.isIdentifier(declaration.name) && declaration.name.text === name);

// The shape a tag in a file stands for: the default export of a component file with a schema, imported by any name, or
// the component itself inside its own file.
const findShape = (file, tagName) => {
	if (shapeByFile.has(file) && shapeNameOf(file) === tagName) {
		return shapeByFile.get(file);
	}

	const imported = findImported(file, tagName);

	return imported?.exported === 'default' ? shapeByFile.get(imported.from) : undefined;
};

// 4. What is written in a file. A name declared once in the same file with `const name = <something written>`, or
// imported from a file of src that exports such a const, is followed one step; anything else that is computed is not.
const unwrap = (node) => {
	let current = node;

	while (current && ts.isParenthesizedExpression(current)) {
		current = current.expression;
	}

	return current;
};

const constants = new Map();
const findConstant = (identifier) => {
	const key = `${identifier.getSourceFile().fileName}#${identifier.text}`;

	if (!constants.has(key)) {
		const found = [];
		const visit = (node) => {
			if ((ts.isVariableDeclaration(node) || ts.isParameter(node) || ts.isBindingElement(node)) && ts.isIdentifier(node.name) && node.name.text === identifier.text) {
				found.push(node);
			}

			ts.forEachChild(node, visit);
		};

		visit(identifier.getSourceFile());

		const [only] = found;
		const isConstant = found.length === 1 && ts.isVariableDeclaration(only) && only.parent.flags & ts.NodeFlags.Const && only.initializer;
		let value = isConstant ? unwrap(only.initializer) : undefined;

		// A name imported from another file of src: the const that file exports under that name.
		if (found.length === 0) {
			const imported = findImported(identifier.getSourceFile().fileName, identifier.text);
			const declaration = imported?.from && imported.exported !== 'default' ? findDeclaration(imported.from, imported.exported) : undefined;

			value = declaration ? findConstant(declaration.name) : undefined;
		}

		constants.set(key, value);
	}

	return constants.get(key);
};

const isWritten = (node) => ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isNumericLiteral(node)
	|| [ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword, ts.SyntaxKind.NullKeyword].includes(node.kind)
	|| (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(node.operand));

const readWritten = (node) => {
	if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
		return node.text;
	}

	if (ts.isNumericLiteral(node)) {
		return Number(node.text);
	}

	if (ts.isPrefixUnaryExpression(node)) {
		return -Number(node.operand.text);
	}

	return node.kind === ts.SyntaxKind.NullKeyword ? null : node.kind === ts.SyntaxKind.TrueKeyword;
};

// What a node holds when all of it is written out (an object of texts, a list of numbers); NOT_WRITTEN otherwise.
const NOT_WRITTEN = Symbol('not written');
const readWholeValue = (node, depth = 0) => {
	const current = unwrap(node);

	if (isWritten(current)) {
		return readWritten(current);
	}

	if (ts.isIdentifier(current) && current.text !== 'undefined' && depth < 3) {
		const constant = findConstant(current);

		return constant ? readWholeValue(constant, depth + 1) : NOT_WRITTEN;
	}

	if (ts.isArrayLiteralExpression(current)) {
		const items = current.elements.map((element) => (ts.isSpreadElement(element) ? NOT_WRITTEN : readWholeValue(element, depth)));

		return items.includes(NOT_WRITTEN) ? NOT_WRITTEN : items;
	}

	if (!ts.isObjectLiteralExpression(current)) {
		return NOT_WRITTEN;
	}

	const value = {};

	for (const property of current.properties) {
		const item = ts.isPropertyAssignment(property) && (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) ? readWholeValue(property.initializer, depth) : NOT_WRITTEN;

		if (item === NOT_WRITTEN) {
			return NOT_WRITTEN;
		}

		value[property.name.text] = item;
	}

	return value;
};

// The schema without this project's own words, for jsonschema: a prop of a kind takes anything there (this check looks
// at it itself), and the names of props (a prop may be called kind or type) stay as they are.
const withoutOwnWords = (schema) => {
	if (!schema || typeof schema !== 'object') {
		return schema;
	}

	const { kind, takesHtmlAttributes, description, title, properties, items, anyOf, additionalProperties, ...rest } = schema;

	return {
		...rest,
		...(properties ? { properties: Object.fromEntries(Object.entries(properties).map(([name, propSchema]) => [name, withoutOwnWords(propSchema)])) } : {}),
		...(items ? { items: withoutOwnWords(items) } : {}),
		...(anyOf ? { anyOf: anyOf.map(withoutOwnWords) } : {}),
		...(additionalProperties === undefined ? {} : { additionalProperties: withoutOwnWords(additionalProperties) }),
	};
};

// The part of a schema that jsonschema's error is about: `.span` of an error at instance.span, or the item of a list.
const schemaAt = (schema, path) => {
	let current = schema;

	for (const key of path) {
		current = typeof key === 'number' ? current?.items : (current?.properties?.[key] ?? (typeof current?.additionalProperties === 'object' ? current.additionalProperties : undefined));
	}

	return current;
};

// A written value beside its schema, with each mistake in plain words.
const checkWhole = (file, node, schema, place, value) => {
	const result = validator.validate(value, withoutOwnWords(schema));

	for (const error of result.errors) {
		const at = error.path.length > 0 ? `${place}${error.path.map((key) => (typeof key === 'number' ? `[${key}]` : `.${key}`)).join('')}` : place;
		const inner = schemaAt(schema, error.path) ?? schema;
		let text = `${at}: ${JSON.stringify(error.instance)?.slice(0, 60)} is written here, and it takes ${describeSchema(inner)}`;

		if (error.name === 'additionalProperties') {
			text = `${at}: "${error.argument}" is not a name it takes (it takes ${Object.keys(inner.properties ?? {}).join(', ')})`;
		} else if (error.name === 'required') {
			text = `${at}: "${error.argument}" is required and missing`;
		}

		report(file, node, text);
	}
};

const objectOptions = (schema) => (schema.type === 'object' ? [schema] : (schema.anyOf ?? []).filter((option) => option.type === 'object'));
const arrayOption = (schema) => (schema.type === 'array' ? schema : (schema.anyOf ?? []).find((option) => option.type === 'array'));

// What is written for one name: its value (a node), or true for a prop written without a value (`<Column span>`).
const BARE = Symbol('a prop without a value');

// Data written for a story: a story file or a story data file (placing-code.md).
const isStoryData = (file) => /\.stories\.jsx$|StoryData\.js$/.test(file);

// The value a name stands for (a const of its file, or one it imports), or a field of one (`demoImage.src`).
const followName = (node) => {
	if (ts.isIdentifier(node)) {
		return node.text === 'undefined' ? undefined : findConstant(node);
	}

	const object = ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) ? findConstant(node.expression) : undefined;
	const property = object && ts.isObjectLiteralExpression(object) ? findKey(object, node.name.text) : undefined;

	return property && unwrap(property.initializer);
};

// A field read out of story data that the data, written out to the end, does not have (`demoVideo.scr`).
const isMissingField = (node) => {
	const owner = ts.isPropertyAccessExpression(node) ? followName(node.expression) : undefined;
	const isStoryObject = Boolean(owner) && ts.isObjectLiteralExpression(owner) && isStoryData(owner.getSourceFile().fileName);

	return isStoryObject && !readObject(owner).hasUnknownPart && !findKey(owner, node.name.text);
};

// Lays what is written at `node` beside `schema`.
// `canHoldMore`: the value is a constant of the code, reached through its name. It may hold more names than the shape
// takes, because other code may read them (the columns of a table with how each sorts, the fill modes of a survey with
// their words), and this check cannot tell whether it does. Data written for a story is for the shape alone, and so is
// an object written at the place itself. Under a prop that is one thing or another (anyOf), an object written out to
// the end is laid beside the options whole, so there a constant may not hold more either.
const checkValue = (file, node, schema, place, { fallback, depth = 0, canHoldMore = false } = {}) => {
	if (!schema) {
		return;
	}

	if (node === BARE && schema.kind === 'function') {
		report(file, fallback, `${place}: it is written without a value (true), and it takes a function`);
		return;
	}

	if (node === BARE) {
		checkWhole(file, fallback, schema, place, true);
		return;
	}

	const current = unwrap(node);

	if (!current) {
		return;
	}

	const options = { fallback, depth, canHoldMore };

	if (ts.isConditionalExpression(current)) {
		checkValue(file, current.whenTrue, schema, place, options);
		checkValue(file, current.whenFalse, schema, place, options);
		return;
	}

	if (ts.isBinaryExpression(current) && [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(current.operatorToken.kind)) {
		checkValue(file, current.right, schema, place, options);
		return;
	}

	const isFunction = ts.isArrowFunction(current) || ts.isFunctionExpression(current);
	const isElement = !isFunction && (ts.isJsxElement(current) || ts.isJsxSelfClosingElement(current) || ts.isJsxFragment(current));

	if (schema.kind) {
		if (schema.kind === 'function' && !isFunction && (isWritten(current) || ts.isObjectLiteralExpression(current) || ts.isArrayLiteralExpression(current) || isElement)) {
			report(file, current, `${place}: something else is written here, and it takes a function`, fallback);
		} else if (schema.kind === 'node' && isFunction) {
			report(file, current, `${place}: a function is written here, and it takes ${describeSchema(schema)}`, fallback);
		}

		return;
	}

	if (isFunction || isElement) {
		// A function or an element where one option of an anyOf is a kind that takes it.
		if (!(schema.anyOf ?? []).some((option) => option.kind === (isFunction ? 'function' : 'node') || ['component', 'any'].includes(option.kind))) {
			report(file, current, `${place}: ${isFunction ? 'a function' : 'an element'} is written here, and it takes ${describeSchema(schema)}`, fallback);
		}

		return;
	}

	if (ts.isIdentifier(current) || ts.isPropertyAccessExpression(current)) {
		const constant = depth < 2 ? followName(current) : undefined;

		if (constant && (isWritten(constant) || ts.isObjectLiteralExpression(constant) || ts.isArrayLiteralExpression(constant))) {
			const isCode = !isStoryData(constant.getSourceFile().fileName);

			checkValue(file, constant, schema, place, { fallback: current, depth: depth + 1, canHoldMore: canHoldMore || isCode });
		} else if (depth < 2 && isMissingField(current)) {
			report(file, current, `${place}: ${current.getText()} is read here, and ${current.expression.getText()} has no field "${current.name.text}": read one it has, or add it there`, fallback);
		}

		return;
	}

	if (isWritten(current)) {
		checkWhole(file, current, schema, place, readWritten(current));
		return;
	}

	if (ts.isObjectLiteralExpression(current)) {
		const whole = readWholeValue(current);
		const candidates = objectOptions(schema);

		// Written out to the end, under an anyOf: jsonschema finds the option that fits.
		if (whole !== NOT_WRITTEN && (schema.anyOf || candidates.length === 0)) {
			checkWhole(file, current, schema, place, whole);
		} else if (candidates.length === 0) {
			report(file, current, `${place}: an object is written here, and it takes ${describeSchema(schema)}`, fallback);
		} else {
			checkProps(file, current, readObject(current), candidates.length === 1 ? candidates[0] : { anyOf: candidates }, place, options);
		}

		return;
	}

	if (ts.isArrayLiteralExpression(current)) {
		const option = arrayOption(schema);

		if (!option) {
			report(file, current, `${place}: a list is written here, and it takes ${describeSchema(schema)}`, fallback);
			return;
		}

		current.elements.forEach((element, index) => {
			if (!ts.isSpreadElement(element)) {
				checkValue(file, element, option.items, `${place}[${index}]`, options);
			}
		});
	}

	// Anything else is computed (a call, a field of something that is not a const, a text with a value in it): it is not
	// checked.
};

// The names and values written in an object literal, a spread of a const object (findConstant) taken in, and whether a
// part of it is not written out (then "required" is not checked).
const readObject = (object, depth = 0) => {
	const entries = [];
	let hasUnknownPart = false;

	for (const property of object.properties) {
		if (ts.isPropertyAssignment(property) && (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))) {
			entries.push({ name: property.name.text, node: property, value: property.initializer });
		} else if (ts.isShorthandPropertyAssignment(property)) {
			entries.push({ name: property.name.text, node: property, value: property.name });
		} else if (ts.isSpreadAssignment(property)) {
			const spread = unwrap(property.expression);
			const constant = ts.isIdentifier(spread) && depth < 2 ? findConstant(spread) : undefined;

			if (constant && ts.isObjectLiteralExpression(constant)) {
				const inner = readObject(constant, depth + 1);

				entries.push(...inner.entries);
				hasUnknownPart ||= inner.hasUnknownPart;
			} else {
				hasUnknownPart = true;
			}
		} else {
			hasUnknownPart = true;
		}
	}

	return { entries, hasUnknownPart };
};

// The names given at one place beside an object schema: none it does not take, none required missing, each value.
const checkObject = (file, node, { entries, hasUnknownPart }, schema, place, { isPartial = false, depth = 0, canHoldMore = false } = {}) => {
	const label = place.endsWith('>') ? place : `${place}:`;
	const join = (name) => (place.endsWith('>') ? `${place} ${name}` : `${place}.${name}`);

	for (const entry of entries) {
		if (Object.hasOwn(schema.properties ?? {}, entry.name)) {
			checkValue(file, entry.value, schema.properties[entry.name], join(entry.name), { fallback: entry.node, depth, canHoldMore });
		} else if (typeof schema.additionalProperties === 'object') {
			checkValue(file, entry.value, schema.additionalProperties, join(entry.name), { fallback: entry.node, depth, canHoldMore });
		} else if (schema.additionalProperties === true || canHoldMore) {
			continue;
		} else if (schema.takesHtmlAttributes && listLeftOutAttributes(schema).includes(entry.name)) {
			report(file, entry.node, `${label} "${entry.name}" is not a name it takes: it has one way to control, onValueChange (components.md, "Props")`);
		} else if (schema.takesHtmlAttributes && entry.name !== 'children' && isHtmlAttribute(schema.takesHtmlAttributes, entry.name)) {
			// children are content, not an attribute: only a shape whose schema names them takes them.
			continue;
		} else {
			report(file, entry.node, `${label} "${entry.name}" is not a name it takes`);
		}
	}

	if (!isPartial && !hasUnknownPart) {
		for (const name of schema.required ?? []) {
			if (!entries.some((entry) => entry.name === name)) {
				report(file, node, `${label} "${name}" is required and missing`);
			}
		}
	}
};

// The same for a schema that is one object or another (anyOf): it passes when one option takes all of it; otherwise the
// option with the fewest mistakes is named, with those mistakes.
const checkProps = (file, node, object, schema, place, options = {}) => {
	if (!schema.anyOf) {
		checkObject(file, node, object, schema, place, options);
		return;
	}

	const tries = schema.anyOf.map((option) => {
		const outer = trial;

		trial = [];
		checkObject(file, node, object, option, place, options);

		const found = trial;

		trial = outer;

		return found;
	});
	// A written value that does not fit (`status: 'error'` beside 'pending') weighs more than a missing prop: the shape
	// whose written values fit is the one that was meant.
	const weigh = (found) => found.length + found.filter((message) => message.text.includes('is written here')).length;
	const best = tries.reduce((nearest, found, index) => (weigh(found) < weigh(tries[nearest]) ? index : nearest), 0);

	if (tries[best].length === 0) {
		checkObject(file, node, object, schema.anyOf[best], place, options);
		return;
	}

	const shapes = schema.anyOf.map((option, index) => `${index + 1}. one with ${(option.required ?? []).join(', ') || 'none of its props required'}`).join('; ');
	const nearest = tries[best].map((message) => `\n    ${message.file}:${message.line}: ${message.text}`).join('');

	report(file, node, `${place.endsWith('>') ? place : `${place}:`} what is written fits none of the ${schema.anyOf.length} shapes it takes (${shapes}); the nearest is ${best + 1}:${nearest}`);
};

// 5. The schemas, each checked against the list of words, and the shapes that have none. A mistake is named in the
// schema file that writes it, at its line: what a schema takes over from a file it imports (another schema, a list of
// a component) is named in that file.
const shapeByFile = new Map();
// Every object a value holds, itself included.
const reach = (value, found) => {
	if (value && typeof value === 'object' && !found.has(value)) {
		found.add(value);
		Object.values(value).forEach((inner) => reach(inner, found));
	}

	return found;
};
// Every object a schema file takes over from the files it imports: what their exports hold.
const listTakenOver = async (file) => {
	const found = new Set();

	for (const statement of sources.get(file).statements.filter(ts.isImportDeclaration)) {
		const imported = resolveImport(file, statement.moduleSpecifier.text);

		if (imported) {
			Object.values(await import(pathToFileURL(imported).href)).forEach((value) => reach(value, found));
		}
	}

	return found;
};
// The property `key` as an object writes it, itself or through a const of the same file it spreads (the last one wins).
const findKey = (object, key) => {
	for (const property of [...object.properties].reverse()) {
		if (ts.isPropertyAssignment(property) && (property.name.text ?? property.name.getText()) === key) {
			return property;
		}

		const spread = ts.isSpreadAssignment(property) && ts.isIdentifier(property.expression) ? findConstant(property.expression) : undefined;
		const inner = spread && ts.isObjectLiteralExpression(spread) ? findKey(spread, key) : undefined;

		if (inner) {
			return inner;
		}
	}

	return undefined;
};
// Where a schema file writes the place of a mistake: the key of its word in the object at its path, or as far along the
// path as the file writes it.
const findPlace = (start, { path, word }) => {
	let node = start;
	let found = start;

	for (const key of word ? [...path, word] : path) {
		let current = unwrap(node);

		if (current && ts.isIdentifier(current)) {
			current = findConstant(current);
		}

		const isObject = current && ts.isObjectLiteralExpression(current);
		const property = isObject ? findKey(current, key) : current && ts.isArrayLiteralExpression(current) && current.elements[key];

		if (!property) {
			return found;
		}

		found = property;
		node = ts.isPropertyAssignment(property) ? property.initializer : property;
	}

	return found;
};

for (const file of files.filter((name) => name.endsWith('.schema.js'))) {
	const name = basename(file, '.schema.js');
	const variable = `${toCamel(name)}Schema`;
	const declaration = findDeclaration(file, variable);
	const componentFile = join(dirname(file), `${name}.jsx`);
	let exported;

	try {
		exported = await import(pathToFileURL(file).href);
	} catch (error) {
		report(file, null, `${basename(file)} does not load in Node (${error.message.split('\n')[0]}): a schema imports other schemas, and a list only from a component that Node can load`);
		continue;
	}

	const schema = exported[variable];

	if (Object.keys(exported).join() !== variable) {
		report(file, declaration, `${basename(file)} exports ${Object.keys(exported).join(', ') || 'nothing'}: it exports only ${variable}`);
	}

	if (!schema) {
		continue;
	}

	const takenOver = await listTakenOver(file);

	for (const mistake of listSchemaMistakes(schema, basename(file))) {
		const along = mistake.path.reduce((values, key) => [...values, values.at(-1)?.[key]], [schema]);

		if (!along.some((value) => takenOver.has(value))) {
			report(file, findPlace(declaration?.initializer, mistake), mistake.text);
		}
	}

	if (schema.title !== name) {
		report(file, findPlace(declaration?.initializer, { path: [], word: 'title' }), `${basename(file)} has the title "${schema.title}": the title is the name of the shape, "${name}"`);
	}

	if (existsSync(componentFile)) {
		shapeByFile.set(componentFile, { name, schema, schemaFile: file });
	} else {
		report(file, null, `${basename(file)} has no ${name}.jsx beside it`);
	}
}

// A shape: a component in a tier of src/materials (tier/Name/Name.jsx), or a part in a folder of its own inside the
// folder of one block or one shape (tier/Name/Part/Part.jsx).
const isShape = (file) => {
	const parts = relative(join(SOURCE_FOLDER, 'materials'), file).split('/');
	const name = shapeNameOf(file);

	if (!file.endsWith('.jsx') || file.includes('.stories.')) {
		return false;
	}

	return (parts.length === 3 && SHAPE_TIERS.includes(parts[0]) && parts[1] === name) || (parts.length === 4 && parts[2] === name);
};

for (const file of files.filter((candidate) => isShape(candidate) && !shapeByFile.has(candidate))) {
	report(file, null, `${basename(file)} is a shape and has no ${shapeNameOf(file)}.schema.js beside it`);
}

// The schema of what an Edge Function receives, beside it (supabase/functions/kofi-webhook/kofiPayment.schema.js), uses
// the same words. It describes no shape: it has no component and no title, and only its function and its test read it.
const FUNCTIONS_FOLDER = resolve('supabase/functions');
const functionSchemaFiles = readdirSync(FUNCTIONS_FOLDER, { recursive: true })
	.filter((name) => name.endsWith('.schema.js'))
	.map((name) => join(FUNCTIONS_FOLDER, name));

for (const file of functionSchemaFiles) {
	for (const [name, schema] of Object.entries(await import(pathToFileURL(file).href))) {
		for (const mistake of listSchemaMistakes(schema, `${basename(file)} (${name})`)) {
			report(file, null, mistake.text);
		}
	}
}

// 6. Every use of a shape in JSX.
const checkTag = (file, node, shape) => {
	const entries = [];
	let hasUnknownPart = false;

	for (const attribute of node.attributes.properties) {
		if (ts.isJsxSpreadAttribute(attribute)) {
			const spread = unwrap(attribute.expression);
			const constant = ts.isIdentifier(spread) ? findConstant(spread) : undefined;

			if (constant && ts.isObjectLiteralExpression(constant)) {
				const inner = readObject(constant);

				entries.push(...inner.entries);
				hasUnknownPart ||= inner.hasUnknownPart;
			} else {
				hasUnknownPart = true;
			}

			continue;
		}

		const name = attribute.name.getText();

		if (name === 'key') {
			continue;
		}

		let value = BARE;

		if (attribute.initializer && ts.isJsxExpression(attribute.initializer)) {
			value = attribute.initializer.expression;
		} else if (attribute.initializer) {
			value = attribute.initializer;
		}

		entries.push({ name, node: attribute, value });
	}

	if (ts.isJsxOpeningElement(node)) {
		const children = node.parent.children.filter((child) => !(ts.isJsxText(child) && child.containsOnlyTriviaWhiteSpaces));
		const [child] = children;

		// One {expression} (a render function such as QueryContent's) is the value; anything else is content.
		if (children.length > 0) {
			entries.push({ name: 'children', node, value: children.length === 1 && ts.isJsxExpression(child) && child.expression ? child.expression : node.parent });
		}
	}

	checkProps(file, node, { entries, hasUnknownPart }, shape.schema, `<${shape.name}>`);
};

// The names written on a tag: each attribute but `key`, and `children` when it has content.
const readWrittenNames = (tag) => {
	const hasChildren = ts.isJsxOpeningElement(tag) && tag.parent.children.some((child) => !(ts.isJsxText(child) && child.containsOnlyTriviaWhiteSpaces));

	return [
		...tag.attributes.properties.filter((attribute) => ts.isJsxAttribute(attribute) && attribute.name.getText() !== 'key').map((attribute) => ({ name: attribute.name.getText(), node: attribute })),
		...(hasChildren ? [{ name: 'children', node: tag }] : []),
	];
};

// 7. The args of a shape's stories: the object at `args:` in the meta and in each story, every name and value, and
// "required" over the meta, the story and the tag of the shape its `render` hands the args to (`<Form {...args}>`), whose
// JSX is also read as any other use. For props that are one shape or another, the args together fit one of them.
const findProperty = (object, name) => object?.properties.find((property) => property.name?.getText() === name);

// The names a story's render writes on the tag of the shape it hands its args to, children included; undefined when no
// such tag takes the args whole, so "required" cannot be told.
const readRenderedNames = (file, render, shape) => {
	const draw = ts.isPropertyAssignment(render) ? unwrap(render.initializer) : undefined;
	const args = draw && (ts.isArrowFunction(draw) || ts.isFunctionExpression(draw)) ? draw.parameters[0]?.name : undefined;
	let names;
	const visit = (node) => {
		const tag = ts.isJsxElement(node) ? node.openingElement : node;
		const isShapeTag = (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) && ts.isIdentifier(tag.tagName) && findShape(file, tag.tagName.text) === shape;

		if (isShapeTag && tag.attributes.properties.some((attribute) => ts.isJsxSpreadAttribute(attribute) && ts.isIdentifier(attribute.expression) && attribute.expression.text === args.text)) {
			names = readWrittenNames(tag);
		}

		ts.forEachChild(node, visit);
	};

	if (args && ts.isIdentifier(args)) {
		visit(draw.body);
	}

	return names;
};

const checkStories = (file, source) => {
	let meta;
	const stories = [];

	for (const statement of source.statements.filter(ts.isVariableStatement)) {
		for (const declaration of statement.declarationList.declarations) {
			const value = declaration.initializer && unwrap(declaration.initializer);

			if (!value || !ts.isObjectLiteralExpression(value)) {
				continue;
			}

			if (declaration.name.getText() === 'meta') {
				meta = value;
			} else if (statement.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)) {
				stories.push({ name: declaration.name.getText(), node: value });
			}
		}
	}

	const component = findProperty(meta, 'component');
	const shape = component && ts.isPropertyAssignment(component) && ts.isIdentifier(component.initializer) ? findShape(file, component.initializer.text) : undefined;

	if (!shape) {
		return;
	}

	const readArgs = (object) => {
		const args = findProperty(object, 'args');
		const written = args && ts.isPropertyAssignment(args) ? unwrap(args.initializer) : undefined;
		// The whole args taken from a constant (`args: NEXT_CON`): what it holds.
		const value = written && ts.isIdentifier(written) ? (followName(written) ?? written) : written;

		if (!value) {
			return { node: object, entries: [], hasUnknownPart: false };
		}

		return ts.isObjectLiteralExpression(value) ? { node: value, ...readObject(value) } : { node: value, entries: [], hasUnknownPart: true };
	};
	// Every name and value, but not "required": the meta and a story each give only a part. For props that are one shape or
	// another, a name here takes what any of the shapes takes.
	const names = [...new Set((shape.schema.anyOf ?? []).flatMap((option) => Object.keys(option.properties)))];
	const eachName = (name) => {
		const found = shape.schema.anyOf.filter((option) => Object.hasOwn(option.properties, name)).map((option) => option.properties[name]);

		return found.length === 1 ? found[0] : { anyOf: found };
	};
	const partSchema = shape.schema.anyOf ? { type: 'object', additionalProperties: false, properties: Object.fromEntries(names.map((name) => [name, eachName(name)])) } : shape.schema;
	const checkPart = (args, place) => checkObject(file, args.node, args, partSchema, place, { isPartial: true });
	const metaArgs = readArgs(meta);

	checkPart(metaArgs, `the args of the meta of <${shape.name}>`);

	for (const story of stories) {
		const args = readArgs(story.node);
		const place = `the args of story ${story.name} of <${shape.name}>`;
		const render = [story.node, meta].map((object) => findProperty(object, 'render')).find(Boolean);
		const drawn = render ? readRenderedNames(file, render, shape) : [];

		checkPart(args, place);

		if (!drawn || metaArgs.hasUnknownPart || args.hasUnknownPart) {
			continue;
		}

		// What the shape gets: the story's args, the meta's that the story does not replace, and what the render writes.
		const given = [...args.entries, ...metaArgs.entries.filter((entry) => !args.entries.some((own) => own.name === entry.name)), ...drawn]
			.filter((entry) => !(ts.isIdentifier(entry.value ?? {}) && entry.value.text === 'undefined'));

		if (shape.schema.anyOf) {
			checkProps(file, story.node, { entries: given, hasUnknownPart: false }, shape.schema, place);
			continue;
		}

		(shape.schema.required ?? []).filter((name) => !given.some((entry) => entry.name === name))
			.forEach((name) => report(file, story.node, `${place}: "${name}" is required by the schema and missing (in the story, its meta and its render)`));
	}
};

for (const [file, source] of sources) {
	const visit = (node) => {
		if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && ts.isIdentifier(node.tagName)) {
			const shape = findShape(file, node.tagName.text);

			if (shape) {
				checkTag(file, node, shape);
			}
		}

		ts.forEachChild(node, visit);
	};

	visit(source);

	if (file.endsWith('.stories.jsx')) {
		checkStories(file, source);
	}
}

// 8. Each schema beside its own component: the props the component takes out of its argument (`({ items, size =
// 'default', ...rest })`, or `const { … } = props` and `props.x`), which of them get a default, and where the rest goes.
const readComponent = (file, name, depth = 0) => {
	const declaration = findDeclaration(file, name);
	const component = declaration?.initializer && unwrap(declaration.initializer);

	if (!component || !(ts.isArrowFunction(component) || ts.isFunctionExpression(component))) {
		return undefined;
	}

	const takes = new Map();
	let rest;
	// Whether the props, taken as one name, are also handed on whole to something other than a tag (`useDraft(props)`),
	// which may read any name of them.
	let isPassedWhole = false;
	const readBinding = (pattern) => {
		for (const element of pattern.elements) {
			if (element.dotDotDotToken) {
				rest = element.name.getText();
			} else {
				takes.set((element.propertyName ?? element.name).text ?? (element.propertyName ?? element.name).getText(), { node: element, hasDefault: Boolean(element.initializer) });
			}
		}
	};
	const [parameter] = component.parameters;

	if (parameter && ts.isObjectBindingPattern(parameter.name)) {
		readBinding(parameter.name);
	}

	const visit = (node) => {
		if (parameter && ts.isIdentifier(parameter.name)) {
			const props = parameter.name.text;

			if (ts.isVariableDeclaration(node) && ts.isObjectBindingPattern(node.name) && node.initializer && ts.isIdentifier(node.initializer) && node.initializer.text === props) {
				readBinding(node.name);
			} else if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === props && !takes.has(node.name.text)) {
				takes.set(node.name.text, { node, hasDefault: false });
			} else if (ts.isJsxSpreadAttribute(node) && ts.isIdentifier(node.expression) && node.expression.text === props) {
				rest = props;
			} else if (ts.isIdentifier(node) && node.text === props && !ts.isPropertyAccessExpression(node.parent) && !ts.isJsxSpreadAttribute(node.parent)
				&& !(ts.isVariableDeclaration(node.parent) && ts.isObjectBindingPattern(node.parent.name))) {
				isPassedWhole = true;
			}
		}

		ts.forEachChild(node, visit);
	};

	visit(component.body);

	// A prop the component uses as if it is always given: it calls it or reads a field of it without `?.`, and never
	// tests it (`&&`, `??`, `?`, `if`, `!`) or gives it a default. Such a prop is required. Inside a function whose
	// parameter has the same name, the name is that parameter, not the prop. A prop renamed where it is taken apart
	// (`offered: offeredList`) is read under its new name.
	const propByLocal = new Map([...takes].map(([prop, taken]) => [ts.isBindingElement(taken.node) && ts.isIdentifier(taken.node.name) ? taken.node.name.text : prop, prop]));
	const references = new Map();
	const listNames = (name) => (ts.isIdentifier(name) ? [name.text] : name.elements?.flatMap((element) => (ts.isOmittedExpression(element) ? [] : listNames(element.name))) ?? []);
	const findReferences = (node, hidden) => {
		if ((ts.isArrowFunction(node) || ts.isFunctionExpression(node)) && node !== component) {
			const inner = new Set([...hidden, ...node.parameters.flatMap((parameter) => listNames(parameter.name))]);

			ts.forEachChild(node, (child) => findReferences(child, inner));

			return;
		}

		const isPropsField = parameter && ts.isIdentifier(parameter.name) && ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === parameter.name.text;
		const isPropName = ts.isIdentifier(node) && !ts.isBindingElement(node.parent) && !(ts.isPropertyAccessExpression(node.parent) && node.parent.name === node);
		const written = (isPropsField && node.name.text) || (isPropName && node.text);
		const prop = isPropsField ? written : propByLocal.get(written);

		if (prop && takes.has(prop) && !hidden.has(written)) {
			const { parent } = node;
			const found = references.get(prop) ?? { isUsedAsGiven: false, isTested: false };
			const isReadThrough = (ts.isCallExpression(parent) || ts.isPropertyAccessExpression(parent) || ts.isElementAccessExpression(parent)) && parent.expression === node;

			if (isReadThrough && !parent.questionDotToken) {
				found.isUsedAsGiven = true;
			} else if (isReadThrough || ts.isConditionalExpression(parent) || ts.isIfStatement(parent) || ts.isPrefixUnaryExpression(parent)
				|| (ts.isBinaryExpression(parent) && [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken].includes(parent.operatorToken.kind))) {
				found.isTested = true;
			}

			references.set(prop, found);

			if (isPropsField) {
				return;
			}
		}

		ts.forEachChild(node, (child) => findReferences(child, hidden));
	};

	findReferences(component.body, new Set());

	for (const [prop, found] of references) {
		takes.get(prop).isUsedAsGiven = found.isUsedAsGiven && !found.isTested && !takes.get(prop).hasDefault;
	}

	// Where the rest goes: an HTML element; a component of a package, which hands it to its element (Base UI's Input,
	// Next.js's Link); another shape; or a component in the same file (Modal's ModalBody), whose props are read in turn.
	const restGoesTo = [];
	const findRest = (node) => {
		if (rest && ts.isJsxSpreadAttribute(node) && ts.isIdentifier(node.expression) && node.expression.text === rest) {
			const tag = node.parent.parent.tagName;
			const tagName = tag.getText();
			const shape = ts.isIdentifier(tag) ? findShape(file, tagName) : undefined;
			const specifier = findImport(file, tagName.split('.')[0])?.moduleSpecifier.text;
			const isFromPackage = Boolean(specifier) && !specifier.startsWith('@/') && !specifier.startsWith('.');

			if (/^[a-z]/.test(tagName) || (!shape && isFromPackage)) {
				restGoesTo.push({ tagName, isHtml: true });
			} else if (shape) {
				restGoesTo.push({ tagName, shape });
			} else {
				restGoesTo.push({ tagName, component: tagName !== name && depth < 2 ? readComponent(file, tagName, depth + 1) : undefined });
			}
		}

		ts.forEachChild(node, findRest);
	};

	findRest(component.body);

	return { node: component, takes, rest, isPassedWhole, restGoesTo };
};

const namesOf = (schema) => new Set((schema.anyOf ?? [schema]).flatMap((option) => Object.keys(option.properties ?? {})));

for (const [file, shape] of shapeByFile) {
	const component = readComponent(file, shape.name);
	const schemaName = basename(shape.schemaFile);

	if (!component) {
		report(file, null, `<${shape.name}> is not \`const ${shape.name} = (…) =>\` in ${basename(file)}, so ${schemaName} is not laid beside it`);
		continue;
	}

	const names = namesOf(shape.schema);
	const required = new Set((shape.schema.anyOf ?? [shape.schema]).flatMap((option) => option.required ?? []));
	const takesHtml = shape.schema.takesHtmlAttributes;
	// An HTML element takes its attributes, and a ref (in React 19 a ref is a prop like any other).
	const restTakes = (prop) => component.restGoesTo.some((target) => (target.isHtml && (prop === 'ref' || (takesHtml && isHtmlAttribute(takesHtml, prop))))
		|| (target.shape && (namesOf(target.shape.schema).has(prop) || (target.shape.schema.takesHtmlAttributes && isHtmlAttribute(target.shape.schema.takesHtmlAttributes, prop))))
		|| target.component?.takes.has(prop));
	const restReachesHtml = component.restGoesTo.some((target) => target.isHtml || target.shape?.schema.takesHtmlAttributes);

	for (const [prop, taken] of component.takes) {
		const optionalIn = (shape.schema.anyOf ?? [shape.schema]).filter((option) => Object.hasOwn(option.properties ?? {}, prop) && !(option.required ?? []).includes(prop));

		if (!names.has(prop)) {
			report(file, taken.node, `<${shape.name}> takes "${prop}", which ${schemaName} does not name`);
		} else if (taken.hasDefault && required.has(prop)) {
			report(file, taken.node, `"${prop}" is required in ${schemaName}, and <${shape.name}> gives it a default: a prop with a default is optional`);
		} else if (taken.isUsedAsGiven && optionalIn.length > 0) {
			report(file, taken.node, `<${shape.name}> uses "${prop}" as always given (it calls it or reads a field of it, and never tests it), and ${schemaName} does not require it`);
		}
	}

	for (const prop of [...names].filter((name) => !component.takes.has(name))) {
		if (!component.rest) {
			report(file, component.node, `${schemaName} names "${prop}", which <${shape.name}> never takes`);
		} else if (!restTakes(prop)) {
			const targets = component.restGoesTo.map((target) => `<${target.tagName}>`).join(', ') || 'nothing';

			report(file, component.node, `${schemaName} names "${prop}", which <${shape.name}> does not take itself, and what it passes the rest to (${targets}) does not take either`);
		}
	}

	if (takesHtml && !restReachesHtml) {
		report(file, component.node, `${schemaName} says takesHtmlAttributes, and <${shape.name}> passes no rest to an HTML element`);
	}

	const html = component.restGoesTo.find((target) => target.isHtml);

	if (html && !takesHtml) {
		report(file, component.node, `<${shape.name}> passes the rest of its props to <${html.tagName}>, and ${schemaName} does not say takesHtmlAttributes`);
	}
}

// 9. Every use of a part of a subject (a component in a .jsx file of src/modules, imported or drawn in its own file),
// which has no schema: only the names. Each name written on a tag, and `children` for its content, is one the part
// takes out of its argument (section 8), and a tag without a spread gives every prop the part uses as always given. A
// spread may hold more names than the part takes (one object for two dialogs), so what it holds is not read. A part
// that takes a rest (`...rest`), or hands its props on whole, takes any name: its uses are not read.
const MODULES_FOLDER = join(SOURCE_FOLDER, 'modules');
const parts = new Map();
// The part a tag stands for: what a .jsx file of src/modules (no story) exports by default or by name, imported by any
// name, or a component of the file the tag stands in.
const findPart = (file, tagName) => {
	const imported = findImported(file, tagName);
	const from = imported ? imported.from : file;
	let name = imported?.exported ?? tagName;

	if (!from || !from.startsWith(MODULES_FOLDER) || !from.endsWith('.jsx') || from.includes('.stories.')) {
		return undefined;
	}

	if (name === 'default') {
		name = sources.get(from).statements.find(ts.isExportAssignment)?.expression.getText();
	}

	const key = `${from}#${name}`;

	if (!parts.has(key)) {
		parts.set(key, readComponent(from, name));
	}

	return parts.get(key);
};

for (const [file, source] of sources) {
	const visit = (node) => {
		const tag = (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && ts.isIdentifier(node.tagName) ? node.tagName.text : undefined;
		const part = tag && /^[A-Z]/.test(tag) ? findPart(file, tag) : undefined;

		if (part && !part.rest && !part.isPassedWhole) {
			const given = readWrittenNames(node);
			const hasSpread = node.attributes.properties.some(ts.isJsxSpreadAttribute);
			const names = [...part.takes.keys()];

			for (const entry of given.filter(({ name }) => !part.takes.has(name))) {
				report(file, entry.node, `<${tag}> "${entry.name}" is not a name it takes (it takes ${names.join(', ') || 'none'})`);
			}

			const missing = names.filter((name) => part.takes.get(name).isUsedAsGiven && !given.some((entry) => entry.name === name));

			for (const name of hasSpread ? [] : missing) {
				report(file, node, `<${tag}> "${name}" is required and missing: <${tag}> uses it as always given (it calls it or reads a field of it, and never tests it), so give it, or let <${tag}> test it`);
			}
		}

		ts.forEachChild(node, visit);
	};

	visit(source);
}

// 10. What came out: nothing when every use and every schema fits.
messages.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);

if (messages.length > 0) {
	console.error(`Uses of a shape or of a part of a subject that do not fit what it takes, or a schema that does not fit its shape (.claude/rules/components.md, "Schemas"):`);
	console.error(messages.map((message) => `${message.file}:${message.line}: ${message.text}`).join('\n'));
	process.exitCode = 1;
}

