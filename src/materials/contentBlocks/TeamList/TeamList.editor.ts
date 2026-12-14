// What the page editor knows about the TeamList block ("Team per groep"): its group in "Blok toevoegen", the props a new
// block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields change
// together. Who is in the team comes from the roles; per group the editor writes what it does, its anchor and what each
// of its roles does.

import { getRoleName } from '@/lib/access/internalRoles';
import type { BlockEditor, BlockField, FieldSection } from '@/lib/content/blockEditor';
import { TEAM_GROUP_ROLES, TEAM_GROUP_TITLES, TEAM_GROUPS } from '@/lib/members/getTeamGroup';
import type { TeamGroup } from '@/lib/members/getTeamGroup';
import { ANCHOR_SECTION } from '@/materials/basics/Section/Section.editor';
import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';

// The fields of one group: what it does, its anchor, and the points of each of its roles.
const createGroupSection = (group: TeamGroup): FieldSection => {
	const roleFields: BlockField[] = TEAM_GROUP_ROLES[group].map((role) => ({
		kind: 'lines',
		path: `responsibilities.${role}`,
		label: getRoleName(role),
		noun: ['punt', 'punten'],
		max: 60,
		hint: 'Wat iemand met deze rol doet. Zonder punten staat de rol niet in de kop.',
	}));

	return {
		title: TEAM_GROUP_TITLES[group],
		fields: [
			{
				kind: 'textarea',
				path: `groups.${group}.text`,
				label: 'Wat de groep doet',
				max: 160,
			},
			{
				kind: 'anchor',
				path: `groups.${group}.id`,
				label: 'Anker',
				hint: 'Waar een knop naar deze groep heen springt, zoals /team#de-leiding.',
			},
			...roleFields,
		],
	};
};

export const teamListEditor: BlockEditor = {
	label: 'Team per groep',
	group: 'lists',
	dataFrom: 'de rollen',
	startProps: {
		groups: {
			leadership: {
				id: 'de-leiding',
				text: 'Zij houden het overzicht: de koers van DAC, het geld en wie een rol krijgt.',
			},
			moderation: {
				id: 'de-moderatie',
				text: 'Zij houden de server veilig en prettig: tickets, meldingen, warns en bans.',
			},
			events: {
				id: 'events-en-de-stand',
				text: 'Zij regelen de meetups en de cons, en staan op de stand als DAC er een heeft.',
			},
			site: {
				id: 'de-site',
				text: 'Zij houden de site en het dashboard bij: het nieuws, de pagina’s en dat alles blijft werken.',
			},
		},
		responsibilities: {
			oyabun: [
				'De koers van DAC',
				'Beslissen over geld',
				'Wie een rol krijgt',
			],
			head_yakuza: [
				'Het team van yakuza',
				'De trials begeleiden en beoordelen',
				'Een rol geven: trial, yakuza of standcrew',
			],
			yakuza: [
				'Tickets en meldingen op Discord',
				'Een warn geven',
				'Bannen, als het echt moet',
			],
			trial_yakuza: [
				'Meelezen bij tickets',
				'Een warn voorstellen; een yakuza beslist',
			],
			event_manager: [
				'Een meetup of con organiseren',
				'De plek, het rooster en de standcrew',
			],
			stand_staff: [
				'Een shift op de stand op een con',
				'Wie langskomt even opvangen',
			],
			editor: [
				'Het nieuws en de bedankposts',
				'Pagina’s van de site aanpassen',
			],
			web_developer: [
				'De site zelf, en dat hij blijft werken',
				'Pagina’s goedkeuren, toevoegen of weghalen',
			],
		},
	},
	sections: [
		{
			title: 'Wat erin staat',
			text: 'Uit de rollen: wie in het team zit, met hun foto, rol en wat ze over zichzelf schreven, zet de site er zelf in.',
			fields: [],
		},
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
		...TEAM_GROUPS.map(createGroupSection),
		ANCHOR_SECTION,
	],
};
