// Storybook stories for DayCalendar: a con day with the programme beside who stands on the stand, each person's stretch
// in six lanes, how many stand per block and a line for now (Default); and the same day as one item per block with its
// faces and a box to tick, as on a phone while choosing blocks (Blocks).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import DayCalendar from './DayCalendar';

// A moment on the con day, in Dutch winter time.
const at = (time: string) => new Date(`2026-11-21T${time}:00+01:00`);

const meta: Meta<typeof DayCalendar> = {
	title: 'Dashboard/DayCalendar',
	component: DayCalendar,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'One day as a calendar: the hours down the side, a narrow column beside a wide one, each with what happens when, a column of numbers per stretch at the end, and a line for now. Items that overlap stand side by side in lanes; yours are dark, an open place has a dashed edge, what is over fades.',
			},
		},
	},
	args: {
		startsAt: at('09:00'),
		endsAt: at('18:30'),
		now: at('11:05'),
		side: {
			heading: 'Programma',
			items: [
				{
					id: 'setup',
					startsAt: at('09:00'),
					endsAt: at('10:00'),
					title: '9:00 Opbouw',
					text: 'Name, Name en Name',
					look: 'past',
				},
				{
					id: 'opens',
					startsAt: at('10:00'),
					title: '10:00 Deuren open',
					look: 'past',
				},
				{
					id: 'meet',
					startsAt: at('13:00'),
					endsAt: at('13:30'),
					title: '13:00 Meet bij de stand',
					text: 'Groepsfoto met wie er is',
				},
				{
					id: 'quiz',
					startsAt: at('15:00'),
					endsAt: at('15:45'),
					title: '15:00 Anime Music Quiz',
				},
				{
					id: 'closes',
					startsAt: at('18:00'),
					title: '18:00 Dicht',
				},
			],
		},
		main: {
			heading: 'Op de stand',
			sub: '6 plekken · min. 3',
			lanes: 6,
			items: [
				{
					id: 'me',
					startsAt: at('10:00'),
					endsAt: at('18:00'),
					title: 'Jij',
					text: '10:00 – 18:00',
					face: { src: '/media/demo-avatar.jpg' },
					look: 'mine',
				},
				{
					id: 'second',
					startsAt: at('10:00'),
					endsAt: at('14:00'),
					title: 'Name',
					text: '10:00 – 14:00',
					face: {},
				},
				{
					id: 'third',
					startsAt: at('10:00'),
					endsAt: at('12:00'),
					title: 'Name',
					text: '10:00 – 12:00',
					face: {},
				},
				{
					id: 'fourth',
					startsAt: at('12:00'),
					endsAt: at('16:00'),
					title: 'Name',
					text: '12:00 – 16:00',
					face: {},
					look: 'new',
				},
				{
					id: 'fifth',
					startsAt: at('14:00'),
					endsAt: at('16:00'),
					title: 'Name',
					text: 'Wil eruit',
					face: {},
					look: 'leaving',
					onClick: fn(),
				},
				{
					id: 'open',
					startsAt: at('16:00'),
					endsAt: at('18:00'),
					title: 'Open plek',
					text: 'Nog 1 nodig',
					look: 'open',
					isSelected: true,
					onClick: fn(),
				},
			],
		},
		counts: {
			heading: 'Staan er',
			items: [
				{
					id: '10',
					startsAt: at('10:00'),
					endsAt: at('12:00'),
					value: '3',
					text: 'van 6',
					isPast: true,
				},
				{
					id: '12',
					startsAt: at('12:00'),
					endsAt: at('14:00'),
					value: '3',
					text: 'van 6',
				},
				{
					id: '14',
					startsAt: at('14:00'),
					endsAt: at('16:00'),
					value: '3',
					text: 'van 6',
				},
				{
					id: '16',
					startsAt: at('16:00'),
					endsAt: at('18:00'),
					value: '1',
					text: '2 tekort',
					isShort: true,
				},
			],
		},
	},
};

export default meta;

type Story = StoryObj<typeof DayCalendar>;

export const Default: Story = {};

export const Blocks: Story = {
	args: {
		counts: undefined,
		main: {
			heading: 'Op de stand',
			items: [
				{
					id: '10',
					startsAt: at('10:00'),
					endsAt: at('12:00'),
					title: '10:00 – 12:00',
					text: 'Jij en 3 anderen',
					faces: [{}, {}, {}],
					look: 'mine',
					isChecked: true,
					onCheckedChange: fn(),
				},
				{
					id: '12',
					startsAt: at('12:00'),
					endsAt: at('14:00'),
					title: '12:00 – 14:00',
					text: '5 staan erin · nog 1 plek',
					faces: [{}, {}, {}, {}, {}],
					onCheckedChange: fn(),
				},
				{
					id: '14',
					startsAt: at('14:00'),
					endsAt: at('16:00'),
					title: '14:00 – 16:00',
					text: 'Vol',
					faces: [{}, {}, {}, {}, {}, {}],
					look: 'full',
				},
				{
					id: '16',
					startsAt: at('16:00'),
					endsAt: at('18:00'),
					title: '16:00 – 18:00',
					text: '2 van min. 3 · nog 1 nodig',
					faces: [{}, {}],
					openPlaces: 1,
					look: 'open',
					onCheckedChange: fn(),
				},
			],
		},
	},
};
