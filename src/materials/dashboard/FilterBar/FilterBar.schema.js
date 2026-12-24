import { buttonSchema } from '@/materials/basics/Button/Button.schema';
import { segmentedControlSchema } from '@/materials/forms/SegmentedControl/SegmentedControl.schema';
import { selectSchema } from '@/materials/forms/Select/Select.schema';

export const filterBarSchema = {
	title: 'FilterBar',
	type: 'object',
	additionalProperties: false,
	properties: {
		choice: {
			...selectSchema,
			description: 'A choice before the filters, such as the edition above a convention\'s documents.',
		},
		filters: {
			...segmentedControlSchema,
			description: 'The filters that choose which rows show, each with its count if it has one; a row of pills unless they pass the variant \'track\'.',
		},
		secondFilters: {
			...segmentedControlSchema,
			description: 'A second set of filters after the first, as a track, for rows that can be split two ways, such as who paid ("Alles · DAC-rekening · Declaraties") after the groups on "Kosten"; a row shows when it fits both. Defaults to none.',
		},
		search: {
			description: 'The search over the list.',
			type: 'object',
			additionalProperties: false,
			required: ['value', 'placeholder', 'ariaLabel', 'onValueChange'],
			properties: {
				value: {
					description: 'What was typed.',
					type: 'string',
				},
				placeholder: {
					description: 'The grey text in the empty field.',
					type: 'string',
				},
				ariaLabel: {
					description: 'What the field is for, for a screen reader.',
					type: 'string',
				},
				onValueChange: {
					description: 'Called with what was typed.',
					kind: 'function',
				},
			},
		},
		hint: {
			description: 'A short line on how the list works, before the button ("Klik een kop om te sorteren").',
			type: 'string',
		},
		action: {
			...buttonSchema,
			description: 'One button at the end of the bar, such as "Staff toevoegen".',
		},
	},
};
