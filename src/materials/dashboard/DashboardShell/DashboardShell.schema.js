import { dashboardMenuSchema } from '@/materials/dashboard/DashboardMenu/DashboardMenu.schema';

export const dashboardShellSchema = {
	title: 'DashboardShell',
	anyOf: [
		{
			description: 'While who you are loads, and on the way to sign in.',
			type: 'object',
			additionalProperties: false,
			required: ['status'],
			properties: {
				status: {
					description: 'Which state the frame is in: empty, in the page\'s colour.',
					enum: ['pending'],
				},
			},
		},
		{
			description: 'When who you are and what you may open did not load.',
			type: 'object',
			additionalProperties: false,
			required: ['status', 'onRetry'],
			properties: {
				status: {
					description: 'Which state the frame is in: the error in the white panel, with a retry.',
					enum: ['error'],
				},
				onRetry: {
					description: 'Called by "Opnieuw proberen".',
					kind: 'function',
				},
			},
		},
		{
			description: 'Once who you are has loaded.',
			type: 'object',
			additionalProperties: false,
			required: ['status', 'menu', 'isOnline', 'isClosed', 'children'],
			properties: {
				status: {
					description: 'Which state the frame is in: the menu, and the open page beside it.',
					enum: ['success'],
				},
				menu: {
					...dashboardMenuSchema,
					description: 'The menu: the modules with their counts, "Jij", who is signed in, the page it marks and what its buttons do.',
				},
				isOnline: {
					description: 'Whether the browser has a network; without one a banner above the page says so.',
					type: 'boolean',
				},
				isClosed: {
					description: 'Whether the open page is closed to the viewer: then the panel says it does not exist instead of showing it.',
					type: 'boolean',
				},
				children: {
					description: 'The page that is open, in its own white panel (DashboardPage).',
					kind: 'node',
				},
			},
		},
	],
};
