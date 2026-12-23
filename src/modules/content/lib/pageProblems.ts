// What: the problems that stop "Ter goedkeuring" and the grey notes beside them: fields that are too long or wrong,
// two sections of the same colour set next to each other, the page's own title, address and description, hidden blocks,
// and links that lead nowhere; and the checks of one address, anchor or number that a field shows at once.
// Why: the fields of the editor say what is wrong while an editor types, and "Ter goedkeuring" stops on the same, so
// both check through here.
// Use: const problems = findProblems(blocks, settings, takenPaths); const problem = findAddressProblem(address);

import { capitalize } from '@/lib/capitalize';
import type { Colorset } from '@/materials/basics/Section/Section';
import { getBlockDefinition } from '@/modules/content/lib/blockDefinitions';
import { COLORSET_NAMES } from '@/modules/content/lib/blockEditor';
import type { BlockField, NumberField } from '@/modules/content/lib/blockEditor';
import { filterVisibleSections, getItemsAt, getTextValue, getValueAt, isShown } from '@/modules/content/lib/blockValues';
import { findPathProblem } from '@/modules/content/lib/findPathProblem';
import { findSiteLinks } from '@/modules/content/lib/findSiteLinks';
import type { PageBlock, PageSettings } from '@/modules/content/lib/pageVersion';

// The longest a page title and its description may be ("8 / 40", "90 / 160").
export const PAGE_TITLE_MAX = 40;
export const PAGE_DESCRIPTION_MAX = 160;

// The addresses a link or a photo field may hold: a web page, a file or place on this site, or an e-mail address. The
// same rule as the database (private.has_unsafe_link): a javascript: link would run code on the site.
export const SAFE_LINK = /^(https?:\/\/|\/|#|mailto:)/i;

// What is wrong with an address, in words for the field and for "Ter goedkeuring", or nothing. Empty is fine: whether an
// address is needed is checked where it is needed.
export const findAddressProblem = (address: string): string | undefined => {
	if (!address) {
		return undefined;
	}

	if (!SAFE_LINK.test(address)) {
		return 'Begin met https://, /, # of mailto:.';
	}

	if (/\s/.test(address)) {
		return 'Een adres heeft geen spaties.';
	}

	if (/^mailto:/i.test(address) && !/^mailto:[^@]+@[^@]+\.[a-z]{2,}$/i.test(address)) {
		return 'Na mailto: komt een e-mailadres, zoals mailto:contact@dutchanimecommunity.nl.';
	}

	if (/^https?:\/\//i.test(address)) {
		// The browser's own reading of a web address; a site without a dot (https://discord) is no web address either.
		try {
			if (!new URL(address).hostname.includes('.')) {
				return 'Na https:// komt de naam van een site, zoals discord.gg.';
			}
		} catch {
			return 'Dit is geen geldig webadres.';
		}
	}

	return undefined;
};

// What is wrong with an anchor (see AnchorField), in words for the field and for "Ter goedkeuring", or nothing. It
// becomes the end of a link and the id of an element, where a space or a capital would break the jump.
export const findAnchorProblem = (anchor: string, isRequired = false): string | undefined => {
	if (!anchor) {
		return isRequired ? 'Vul een anker in: een link naar dit deel heeft er een nodig.' : undefined;
	}

	if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(anchor)) {
		return 'Alleen kleine letters, cijfers en streepjes ertussen, zoals logo-en-fotos.';
	}

	return undefined;
};

// Whether a number field takes whole numbers only: everything but an amount in euros, unless its step says otherwise.
const isWholeNumber = (field: NumberField): boolean => !field.isEuros && Number.isInteger(field.step ?? 1);

// What is wrong with the value of a number field, or nothing. Not set is fine.
export const findNumberProblem = (field: NumberField, value: unknown): string | undefined => {
	if (value === undefined) {
		return undefined;
	}

	if (typeof value !== 'number' || value < field.min || value > field.max) {
		return `Een getal van ${field.min} tot ${field.max}.`;
	}

	if (isWholeNumber(field) && !Number.isInteger(value)) {
		return 'Een heel getal, zonder komma.';
	}

	return undefined;
};

// The paths among these fields that must be filled in now: the description of a photo that is set and shown. "Ter
// goedkeuring" stops on the same, and the field says so at once. A field hidden by onlyFor asks nothing, as there.
export const findRequiredPaths = (fields: BlockField[], holder: unknown): string[] => {
	const paths: string[] = [];

	for (const blockField of fields) {
		if (!isShown(blockField.onlyFor, holder)) {
			continue;
		}

		if (blockField.kind === 'image' && blockField.altPath && getTextValue(getValueAt(holder, blockField.path))) {
			paths.push(blockField.altPath);
		}
	}

	return paths;
};

// Something to fix or to know before sending. A red one stops sending; a grey one is a note.
export type PageProblem = {
	key: string;
	isBlocking: boolean;
	title: string;
	detail: string;
	// The block it is about, so "Ga erheen" opens it; none for the page itself.
	blockId?: string;
};

// Where an item is, for the name of a problem: "bedrag 2", or "con 1 van soort 2" for an item in an item.
type ItemPlace = {
	noun: string;
	number: number;
};

// The name of a field in a problem: "De titel van Vragen" for a field of the block, "Antwoord bij vraag 2 in Vragen"
// for a field of an item, "Naam bij con 1 van soort 2 in Waar je ons vindt" for an item in an item.
const formatProblemName = (label: string, places: ItemPlace[], blockLabel: string): string => {
	if (places.length === 0) {
		return `De ${label.toLowerCase()} van ${blockLabel}`;
	}

	// The outermost place comes last: "con 1 van soort 2".
	const innermostFirst = places.toReversed();
	const where = innermostFirst.map((place) => `${place.noun} ${place.number}`).join(' van ');

	return `${label} bij ${where} in ${blockLabel}`;
};

// What is wrong in the fields of a block, its lists and the lists in their items: text longer than it may be or a
// line left empty, a number that is not one or out of range, a button without words or without an address, an
// address that is not a web page, a place on the site or an e-mail address, and a photo without a description.
const findFieldProblems = (block: PageBlock): PageProblem[] => {
	const definition = getBlockDefinition(block);
	const problems: PageProblem[] = [];

	const add = (key: string, title: string, detail: string) => {
		problems.push({
			key,
			isBlocking: true,
			title,
			detail,
			blockId: block.id,
		});
	};

	const checkLength = (text: string, max: number | undefined, name: string, key: string) => {
		if (max && text.length > max) {
			add(key, `${name} is te lang`, `${text.length} tekens, hooguit ${max}`);
		}
	};

	const checkAddress = (address: string, name: string, key: string) => {
		const problem = findAddressProblem(address);

		if (problem) {
			add(key, `${name} gaat nergens heen`, problem);
		}
	};

	// The problems of these fields in one holder: the block's props or an item, at these places in its lists.
	const check = (fields: BlockField[], holder: unknown, places: ItemPlace[], key: string) => {
		for (const blockField of fields) {
			if (!isShown(blockField.onlyFor, holder) || blockField.kind === 'colorset') {
				continue;
			}

			const value = getValueAt(holder, blockField.path);
			const name = formatProblemName(blockField.label, places, definition.label);
			const fieldKey = `${key}-${blockField.path}`;

			if (blockField.kind === 'text' || blockField.kind === 'textarea') {
				checkLength(getTextValue(value), blockField.max, name, fieldKey);
			}

			if (blockField.kind === 'number') {
				const problem = findNumberProblem(blockField, value);

				if (problem) {
					add(fieldKey, `${name} kan zo niet`, problem);
				}
			}

			if (blockField.kind === 'address') {
				checkAddress(getTextValue(value), name, fieldKey);
			}

			if (blockField.kind === 'anchor') {
				const problem = findAnchorProblem(getTextValue(value), blockField.isRequired);

				if (problem) {
					add(fieldKey, `${name} kan zo niet`, problem);
				}
			}

			if (blockField.kind === 'event' && !getTextValue(value)) {
				add(fieldKey, `${definition.label}: nog geen evenement gekozen`, 'Kies welk evenement erin staat');
			}

			if (blockField.kind === 'link' && value !== undefined) {
				const words = getTextValue(getValueAt(value, 'value'));
				const address = getTextValue(getValueAt(value, 'url'));

				checkLength(words, blockField.max, name, `${fieldKey}-value`);
				checkAddress(address, name, `${fieldKey}-url`);

				if (!words || !address) {
					add(`${fieldKey}-empty`, words ? `${name} heeft geen adres` : `${name} heeft geen tekst`, 'Vul beide in, of maak beide leeg');
				}
			}

			if (blockField.kind === 'image' && blockField.altPath && getTextValue(value) && !getTextValue(getValueAt(holder, blockField.altPath)).trim()) {
				add(`${fieldKey}-alt`, `${name} heeft geen beschrijving`, 'Moet, voor wie hem niet ziet');
			}

			if (blockField.kind === 'lines') {
				getItemsAt(holder, blockField.path).forEach((line, index) => {
					const lineName = formatProblemName(`${capitalize(blockField.noun[0])} ${index + 1} van ${blockField.label.toLowerCase()}`, places, definition.label);

					if (!getTextValue(line).trim()) {
						add(`${fieldKey}-${index}`, `${lineName} is leeg`, 'Vul hem in of haal hem weg');
					}

					checkLength(getTextValue(line), blockField.max, lineName, `${fieldKey}-${index}-long`);
				});
			}

			if (blockField.kind === 'list') {
				const items = getItemsAt(holder, blockField.path);

				if (blockField.maxItems && items.length > blockField.maxItems) {
					add(`${fieldKey}-count`, `${name} heeft te veel ${blockField.noun[1]}`, `${items.length}, hooguit ${blockField.maxItems}`);
				}

				items.forEach((item, index) => {
					const place = {
						noun: blockField.noun[0],
						number: index + 1,
					};

					check(blockField.fields, item, [...places, place], `${fieldKey}-${index}`);
				});
			}
		}
	};

	for (const section of filterVisibleSections(definition, block.props)) {
		check(section.fields, block.props, [], block.id);
	}

	return problems;
};

// Everything to fix or to know before the page is sent: fields that are too long, two sections of the same colour set
// next to each other, the page's own title, address and description, and blocks that are hidden.
export const findProblems = (blocks: PageBlock[], settings: PageSettings, takenPaths: string[]): PageProblem[] => {
	const problems: PageProblem[] = [];
	const pathProblem = findPathProblem(settings.path, takenPaths);

	if (pathProblem) {
		problems.push({
			key: 'page-path',
			isBlocking: true,
			title: 'Het adres van de pagina kan zo niet',
			detail: pathProblem,
		});
	}

	if (!settings.title.trim() || settings.title.length > PAGE_TITLE_MAX) {
		problems.push({
			key: 'page-title',
			isBlocking: true,
			title: settings.title.trim() ? 'De titel van de pagina is te lang' : 'De pagina heeft geen titel',
			detail: `${settings.title.length} tekens, hooguit ${PAGE_TITLE_MAX}`,
		});
	}

	if (settings.description.length > PAGE_DESCRIPTION_MAX) {
		problems.push({
			key: 'page-description',
			isBlocking: true,
			title: 'De beschrijving voor Google is te lang',
			detail: `${settings.description.length} tekens, hooguit ${PAGE_DESCRIPTION_MAX}`,
		});
	}

	const visibleBlocks = blocks.filter((block) => !block.hidden);

	visibleBlocks.forEach((block, index) => {
		problems.push(...findFieldProblems(block));

		const colorset = getTextValue(block.props.colorset);
		const next = visibleBlocks[index + 1];

		if (colorset && next && getTextValue(next.props.colorset) === colorset) {
			problems.push({
				key: `${block.id}-colorset`,
				isBlocking: true,
				title: `${getBlockDefinition(block).label} en ${getBlockDefinition(next).label} hebben hetzelfde vlak`,
				detail: `Twee keer ${COLORSET_NAMES[colorset as Colorset] ?? colorset} naast elkaar kan niet`,
				blockId: next.id,
			});
		}
	});

	for (const block of blocks) {
		if (block.hidden) {
			problems.push({
				key: `${block.id}-hidden`,
				isBlocking: false,
				title: `${getBlockDefinition(block).label} staat verborgen`,
				detail: 'Mag; dan staat hij niet op de site',
				blockId: block.id,
			});
		}
	}

	return problems;
};

// Grey notes on a page's own menu bar and footer (Home's are the ones every page follows): a link to an address that
// could be a page but is no page on the site (gone, off the site, never approved), so it would lead to the 404 page. An
// address where the code has a page of its own (/login, /events/…) is not a page address and is not checked.
export const findDeadSiteLinks = (blocks: PageBlock[], sitePaths: string[]): PageProblem[] => {
	const problems: PageProblem[] = [];

	for (const block of blocks) {
		for (const link of findSiteLinks([block.props])) {
			if (findPathProblem(link, []) !== undefined || sitePaths.includes(link)) {
				continue;
			}

			problems.push({
				key: `${block.id}-link-${link}`,
				isBlocking: false,
				title: `${getBlockDefinition(block).label} linkt naar ${link}`,
				detail: 'Daar staat geen pagina; een bezoeker komt op de melding dat de pagina niet bestaat',
				blockId: block.id,
			});
		}
	}

	return problems;
};

// A grey note on a page that a menu bar or a footer links to, when the draft gives it another address or takes it off
// the site: the link would then lead nowhere until it is changed there (on Home, or on a page with its own).
export const findLinkToMovedPage = (live: PageSettings, draft: PageSettings, siteLinks: string[]): PageProblem[] => {
	if (!live.isVisible || !siteLinks.includes(live.path)) {
		return [];
	}

	if (!draft.isVisible) {
		return [{
			key: 'page-linked-off',
			isBlocking: false,
			title: 'Het menu of de footer linkt naar deze pagina',
			detail: `Gaat hij van de site, haal de link naar ${live.path} dan weg uit de menubalk of footer`,
		}];
	}

	if (draft.path !== live.path) {
		return [{
			key: 'page-linked-moved',
			isBlocking: false,
			title: 'Het menu of de footer linkt naar het oude adres',
			detail: `Zet de link naar ${live.path} in de menubalk of footer op ${draft.path}`,
		}];
	}

	return [];
};
