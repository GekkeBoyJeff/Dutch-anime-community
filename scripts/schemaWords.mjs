// What: the closed list of words, types and kinds a shape's schema may use, each type and kind in a few words and as
// the type it becomes in src/types/shapes.ts, the function that lists every mistake in a schema against them, and the
// function that says in plain words what a schema takes.
// Why: jsonschema lets every value through a word or a kind it does not know ('requried', 'strng'), so a slip in a
// schema would silently check nothing. checkShapes.mjs names a mistake with these words, writeShapeTypes.mjs writes
// the types of the shapes with them, and Storybook writes the type of a prop on a Docs page with them
// (.storybook/preview.jsx).
// Use: listSchemaMistakes(columnSchema, 'Column.schema.js') → [] or [{ path, word, text }];
// describeSchema({ type: 'string' }) → 'a text'

// The words of JSON Schema (draft-07) a schema may use. Not `default`: the default stands in the component
// (`variant = 'primary'`), where Storybook reads it, and nothing would keep a second copy in the schema equal to it.
const STANDARD_WORDS = ['title', 'description', 'type', 'enum', 'properties', 'required', 'additionalProperties', 'items', 'anyOf'];
// The words of this project. kind: a value JSON Schema has no type for (a function, a React node, a Date), or any value
// at all; the check looks only at whether such a prop is given, and at a function or an element written where the other
// is asked. takesHtmlAttributes: the shape hands what is left to an HTML element, so every attribute of that
// @types/react interface ('HTMLAttributes', 'InputHTMLAttributes') is allowed too (by name only).
const OWN_WORDS = ['kind', 'takesHtmlAttributes'];

// Each type of JSON Schema that holds one value, in a few words and as its type in shapes.ts. An object and a list
// are described, and written, from what they hold.
export const PLAIN_TYPES = {
	string: { text: 'a text', type: 'string' },
	number: { text: 'a number', type: 'number' },
	integer: { text: 'a whole number', type: 'number' },
	boolean: { text: 'true or false', type: 'boolean' },
	null: { text: 'null', type: 'null' },
};
const TYPES = [...Object.keys(PLAIN_TYPES), 'object', 'array'];

// Each kind in a few words, and as its type in shapes.ts: the nearest type there is. Any function passes as a
// function, and ref, component and any take every value (`unknown`).
export const KINDS = {
	function: { text: 'a function', type: '(...args: never[]) => unknown' },
	node: { text: 'something React draws (a text, an element)', type: 'ReactNode' },
	ref: { text: 'a ref', type: 'unknown' },
	component: { text: 'a component', type: 'unknown' },
	element: { text: 'an element of the page (HTMLElement)', type: 'HTMLElement' },
	date: { text: 'a Date', type: 'Date' },
	regexp: { text: 'a RegExp', type: 'RegExp' },
	any: { text: 'any value', type: 'unknown' },
};

// The attributes of its HTML element that a shape does not take, although its interface names them: there is one way
// to control a shape (components.md, "Props"), so a shape that names `onValueChange` takes no `onChange`.
export const listLeftOutAttributes = (schema) => (Object.hasOwn(schema.properties ?? {}, 'onValueChange') ? ['onChange'] : []);

// Up to this many values of a list are named in a description; Storybook lists all of a longer one under it.
export const NAMED_VALUES = 6;

const quote = (value) => (typeof value === 'string' ? `'${value}'` : String(value));

// What a schema takes, in a few plain words: 'a text', "one of 'start', 'end'", 'a list of the props of Button'.
export const describeSchema = (schema) => {
	if (schema.kind) {
		return KINDS[schema.kind]?.text ?? schema.kind;
	}

	if (schema.enum) {
		const named = schema.enum.slice(0, NAMED_VALUES).map(quote).join(', ');

		return schema.enum.length > NAMED_VALUES ? `one of ${schema.enum.length} values (${named}, …)` : `one of ${named}`;
	}

	if (schema.anyOf) {
		return schema.anyOf.map(describeSchema).join(', or ');
	}

	if (schema.type === 'array') {
		return `a list of ${describeSchema(schema.items)}`;
	}

	if (schema.type === 'object') {
		if (schema.title) {
			return `the props of ${schema.title}`;
		}

		const names = Object.keys(schema.properties ?? {}).map((name) => (schema.required?.includes(name) ? name : `${name}?`));

		if (names.length === 0) {
			return schema.additionalProperties === true ? 'an object with any names' : `an object of ${describeSchema(schema.additionalProperties)} by name`;
		}

		return `an object { ${names.slice(0, NAMED_VALUES).join(', ')}${names.length > NAMED_VALUES ? ', …' : ''} }`;
	}

	return PLAIN_TYPES[schema.type]?.text ?? 'something';
};

// Every mistake in one schema and the schemas inside it, each with where it is: `path`, the keys from the top of the
// exported object to the schema it is about (['properties', 'items', 'items']), and `word`, the key in that schema it is
// about (none when the schema itself is wrong, or a word is missing).
export const listSchemaMistakes = (schema, place, path = []) => {
	const mistakes = [];
	const add = (text, word) => mistakes.push({ path, word, text: `${place}: ${text}` });

	if (schema === undefined) {
		return [{ path, text: `${place}: is undefined: the schema it is taken from does not have it` }];
	}

	if (schema === null || typeof schema !== 'object' || Array.isArray(schema)) {
		return [{ path, text: `${place}: is not a schema (an object)` }];
	}

	for (const word of Object.keys(schema)) {
		if (word === 'default') {
			add('"default" is not a word a schema may use: the default stands in the component (`name = \'value\'`), and Storybook reads it there', word);
		} else if (!STANDARD_WORDS.includes(word) && !OWN_WORDS.includes(word)) {
			add(`"${word}" is not a word a schema may use (${[...STANDARD_WORDS, ...OWN_WORDS].join(', ')})`, word);
		}
	}

	if (schema.description !== undefined && typeof schema.description !== 'string') {
		add('its description is not a text', 'description');
	}

	const says = ['type', 'enum', 'anyOf', 'kind'].filter((word) => schema[word] !== undefined);

	if (says.length !== 1) {
		add(`says what it holds ${says.length === 0 ? 'nowhere' : `${says.length} times (${says.join(', ')})`}: give exactly one of type, enum, anyOf or kind`, says.at(-1));
	}

	if (schema.type !== undefined && !TYPES.includes(schema.type)) {
		add(`type "${schema.type}" is not a type a schema may use (${TYPES.join(', ')})`, 'type');
	}

	if (schema.kind !== undefined && !Object.hasOwn(KINDS, schema.kind)) {
		add(`kind "${schema.kind}" is not one of ${Object.keys(KINDS).join(', ')}`, 'kind');
	}

	if (schema.enum !== undefined && (!Array.isArray(schema.enum) || schema.enum.length === 0)) {
		add('enum is not a list with at least one value', 'enum');
	}

	if (schema.anyOf !== undefined) {
		if (!Array.isArray(schema.anyOf) || schema.anyOf.length < 2) {
			add('anyOf is not a list of at least two schemas', 'anyOf');
		} else {
			schema.anyOf.forEach((option, index) => mistakes.push(...listSchemaMistakes(option, `${place} (option ${index + 1})`, [...path, 'anyOf', index])));
		}
	}

	if (schema.title !== undefined && schema.type !== 'object' && schema.anyOf === undefined) {
		add('"title" belongs to the props of a shape (an object, or an anyOf of objects)', 'title');
	}

	if (schema.type === 'object') {
		// An explicit true is a map of any names with any values (Record<string, unknown>); left out, any name would pass
		// by accident.
		if (schema.additionalProperties === undefined) {
			add('an object needs additionalProperties: false (or a schema for every other name), else any name passes');
		} else if (typeof schema.additionalProperties === 'object') {
			mistakes.push(...listSchemaMistakes(schema.additionalProperties, `${place}[any name]`, [...path, 'additionalProperties']));
		} else if (typeof schema.additionalProperties !== 'boolean') {
			add('additionalProperties is not false, true or a schema', 'additionalProperties');
		}

		for (const [name, propSchema] of Object.entries(schema.properties ?? {})) {
			mistakes.push(...listSchemaMistakes(propSchema, `${place}.${name}`, [...path, 'properties', name]));
		}

		if (schema.required !== undefined && !Array.isArray(schema.required)) {
			add('required is not a list of names', 'required');
		}

		for (const name of Array.isArray(schema.required) ? schema.required : []) {
			if (!Object.hasOwn(schema.properties ?? {}, name)) {
				add(`requires "${name}", which is not one of its properties`, 'required');
			}
		}

		if (schema.takesHtmlAttributes !== undefined && !/^[A-Z][A-Za-z]*HTMLAttributes$|^HTMLAttributes$/.test(schema.takesHtmlAttributes)) {
			add('takesHtmlAttributes names an interface of @types/react, such as \'HTMLAttributes\'', 'takesHtmlAttributes');
		}
	} else {
		for (const word of ['properties', 'required', 'additionalProperties', 'takesHtmlAttributes']) {
			if (schema[word] !== undefined) {
				add(`"${word}" belongs to an object (type: 'object')`, word);
			}
		}
	}

	if (schema.type === 'array') {
		if (schema.items === undefined) {
			add('a list needs items, else any item passes');
		} else {
			mistakes.push(...listSchemaMistakes(schema.items, `${place}[]`, [...path, 'items']));
		}
	} else if (schema.items !== undefined) {
		add('"items" belongs to a list (type: \'array\')', 'items');
	}

	return mistakes;
};
