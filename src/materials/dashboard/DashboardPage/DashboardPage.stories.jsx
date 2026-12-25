import { fn } from 'storybook/test';

import Card from '@/materials/components/Card/Card';
import ListItem from '@/materials/components/ListItem/ListItem';

import DashboardPage from './DashboardPage';

// items: What the page in the frame shows: a few notifications.
const renderItems = (items) => (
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

const meta = {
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

export const Default = {};

export const Hero = {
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

export const HeroWithContent = {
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
			heroContent={(items) => (
				<Card title="Nieuwste melding">
					{renderItems(items.slice(0, 1))}
				</Card>
			)}
		>
			{renderItems}
		</DashboardPage>
	),
};

export const Breadcrumb = {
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

export const Failed = {
	args: {
		query: {
			status: 'error',
			refetch: fn(),
			data: undefined,
		},
	},
};

export const Missing = {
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

export const Waiting = {
	args: {
		query: {
			status: 'pending',
			refetch: fn(),
			data: undefined,
		},
	},
};

export const WaitingInbox = {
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
