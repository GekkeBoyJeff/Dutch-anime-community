import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { IconName } from '@/materials/basics/Icon/Icon';
import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';

import DashboardPage from './DashboardPage';
import type { DashboardPageHeader, DashboardPageWithQuery } from './DashboardPage';

// What the page in the frame shows: a few notifications.
type StoryItem = {
	id: number;
	title: string;
	when: string;
	icon: IconName;
	url: string;
};

const renderItems = (items: StoryItem[]) => (
	<ul>
		{items.map((item) => (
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
);

// Typed with the props of a page with a query: Storybook cannot work out the args of a component whose props are a
// union (with or without a query).
const meta: Meta<DashboardPageHeader & DashboardPageWithQuery<StoryItem[]>> = {
	title: 'Dashboard/DashboardPage',
	component: DashboardPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/meldingen/',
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
					icon: 'euro',
					when: '10 min',
					url: '/dashboard/jij/declaraties/',
				},
				{
					id: 2,
					title: 'Nieuw evenement: Watchparty in #cinema',
					icon: 'calendar',
					when: 'Gisteren',
					url: '/dashboard/evenementen/',
				},
			],
		},
	},
	// The page in the frame is JSX, given its data, so the render puts a list there; everything else comes from args.
	render: (args) => (
		<DashboardPage {...args}>
			{renderItems}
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
			heroContent={(items: StoryItem[]) => (
				<Card title="Nieuwste melding">
					{renderItems(items.slice(0, 1))}
				</Card>
			)}
		>
			{renderItems}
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

export const Failed: Story = {
	args: {
		query: {
			status: 'error',
			refetch: fn(),
			data: undefined,
		},
	},
};

export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				pathname: '/dashboard/geld/declaraties/declaratie/',
			},
		},
	},
	args: {
		title: 'Declaratie',
		query: {
			status: 'success',
			refetch: fn(),
			data: null,
		},
		missing: {
			title: 'Deze declaratie bestaat niet',
			text: 'Of je mag hem niet zien.',
			action: {
				value: 'Naar Declaraties',
				url: '/dashboard/geld/declaraties/',
			},
			size: 'page',
		},
	},
};

export const Waiting: Story = {
	args: {
		query: {
			status: 'pending',
			refetch: fn(),
			data: undefined,
		},
	},
};

export const WaitingInbox: Story = {
	parameters: {
		nextjs: {
			navigation: {
				pathname: '/dashboard/berichten/mail/',
			},
		},
	},
	args: {
		title: 'Mail',
		loadingShape: 'inbox',
		query: {
			status: 'pending',
			refetch: fn(),
			data: undefined,
		},
	},
};
