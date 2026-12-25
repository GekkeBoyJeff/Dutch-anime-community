import PlaceholderPage from './PlaceholderPage';

const meta = {
	title: 'Dashboard/PlaceholderPage',
	component: PlaceholderPage,
	parameters: {
		// PlaceholderPage reads the modules from the dashboard's layout and its place from the address (usePathname).
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: { pathname: '/dashboard/beheer/koppelingen/' },
		},
	},
};

export default meta;

export const Default = {};

export const Help = {
	parameters: {
		nextjs: {
			navigation: { pathname: '/dashboard/help/' },
		},
	},
};
