// Storybook stories for DashboardPage: the "Meldingen" page in its frame, its header on the page colour above the white
// panel, with its notifications loaded (Default); the same page with the member's name as its header, as "Jij" opens
// (Hero); with a greeting there and part of the page under it on the page colour, as a member's Start has
// (HeroWithContent); and with only the breadcrumb, for a page whose content names it (Breadcrumb). The query's status and data are in the
// controls: without data and with status 'pending' it shows the shape of a page after 0.3 s, a few cards or, with
// `loadingShape` 'inbox', the list and open conversation of "Berichten"; with status 'error' the retry; with data null
// and a `missing` that empty state under the header.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';
import NotificationList from '@/materials/dashboard/NotificationList/NotificationList';
import type { NotificationListItem } from '@/materials/dashboard/NotificationList/NotificationList';

import DashboardPage from './DashboardPage';
import type { DashboardPageHeader, DashboardPageWithQuery } from './DashboardPage';

// Typed with the props of a page with a query: Storybook cannot work out the args of a component whose props are a
// union (with or without a query).
const meta: Meta<DashboardPageHeader & DashboardPageWithQuery<NotificationListItem[]>> = {
	title: 'Dashboard/DashboardPage',
	component: DashboardPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/meldingen/',
			},
		},
		docs: {
			description: {
				component: 'The frame of a dashboard page: its header on the page colour (in the look `hero` with what the page puts under it there, `heroContent`, given the same data), and under it, in the white panel, the page once its data has loaded (its sections, and the cards in their columns and stacks, enter as a wave in reading order), the shape of a page after 0.3 s while the first load runs (`loadingShape`: a few cards, or the rows of a list beside an open conversation for an inbox), the same "niet geladen" with a retry when loading failed, or the empty state in `missing` for a detail that does not exist. A page without data (Apps) passes no query, and the frame shows it at once.',
			},
		},
	},
	args: {
		title: 'Meldingen',
		failedText: 'Je meldingen zijn niet geladen.',
		query: {
			status: 'success',
			refetch: fn(),
			data: [
				{
					id: 1,
					title: 'Je declaratie is betaald',
					text: '€ 24,50 voor de huur van het busje.',
					icon: 'euro',
					when: '10 min',
					isToday: true,
					url: '/dashboard/jij/declaraties/',
				},
				{
					id: 2,
					title: 'Nieuw evenement: Watchparty in #cinema',
					icon: 'calendar',
					when: 'Gisteren',
					isToday: false,
					url: '/dashboard/evenementen/',
				},
			],
		},
	},
	// The page in the frame is JSX, given its data, so the render puts a notification list there; everything else comes
	// from args.
	render: (args) => (
		<DashboardPage {...args}>
			{(items: NotificationListItem[]) => (
				<NotificationList
					items={items}
					onItemOpen={fn()}
				/>
			)}
		</DashboardPage>
	),
};

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Hero: Story = {
	parameters: {
		nextjs: {
			navigation: {
				pathname: '/dashboard/jij/',
			},
		},
	},
	args: {
		variant: 'hero',
		title: 'Name Surname',
		facts: [
			{ text: 'Lid sinds 2024' },
			{ text: '@namesurname' },
		],
		actions: [
			{
				value: 'Kaart tonen',
				variant: 'tertiary',
				icon: 'id-card',
				onClick: fn(),
			},
		],
	},
};

export const HeroWithContent: Story = {
	parameters: {
		nextjs: {
			navigation: {
				pathname: '/dashboard/',
			},
		},
	},
	args: {
		variant: 'hero',
		title: 'Hoi Name',
		facts: [
			{ text: 'Donderdag 19 november' },
		],
	},
	// What the hero holds is JSX, given the same data as the page, so the render puts the newest notification there in a
	// card; everything else comes from args.
	render: (args) => (
		<DashboardPage
			{...args}
			heroContent={(items: NotificationListItem[]) => (
				<Card title="Nieuwste melding">
					<ul>
						{items.slice(0, 1).map((item) => (
							<ListItem
								key={item.id}
								title={item.title}
								sub={item.when}
								mark={{ icon: item.icon }}
								url={item.url}
								trailingIcon="arrow-right"
							/>
						))}
					</ul>
				</Card>
			)}
		>
			{(items: NotificationListItem[]) => (
				<NotificationList
					items={items}
					onItemOpen={fn()}
				/>
			)}
		</DashboardPage>
	),
};

export const Breadcrumb: Story = {
	parameters: {
		nextjs: {
			navigation: {
				pathname: '/dashboard/jij/supporter/',
			},
		},
	},
	args: {
		variant: 'breadcrumb',
		title: 'Supporter',
	},
};
