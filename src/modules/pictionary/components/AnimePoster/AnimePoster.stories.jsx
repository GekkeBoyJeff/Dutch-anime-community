import { fn } from 'storybook/test';

import { buildAnimeHintsUrl } from '@/lib/urls/buildPictionaryUrls';
import { getHintTag } from '@/modules/pictionary/lib/findAnimeHints';
import { getAnimeFacts } from '@/modules/pictionary/lib/readAnimeCatalog';
import { ATTACK_ON_TITAN, ONE_PIECE } from '@/modules/pictionary/pictionaryStoryData';

import AnimePoster from './AnimePoster';

const meta = {
	title: 'Dashboard/Pictionary/AnimePoster',
	component: AnimePoster,
	parameters: {
		column: 3,
	},
	args: {
		anime: ATTACK_ON_TITAN,
		tag: getHintTag(3),
		text: getAnimeFacts(ATTACK_ON_TITAN),
		onClick: fn(),
	},
};

export default meta;

export const Default = {};

export const Disabled = {
	args: {
		tag: getHintTag(0),
		disabled: true,
	},
};

export const InLibrary = {
	args: {
		anime: ONE_PIECE,
		tag: {
			value: '#14',
			tone: 'glass',
		},
		text: undefined,
		hintCount: 1,
		tags: [{
			value: 'Hint te lang',
			tone: 'yellow',
			icon: 'warning',
		}],
		url: buildAnimeHintsUrl(ONE_PIECE.mal_id, new URLSearchParams()),
		onClick: undefined,
	},
};
