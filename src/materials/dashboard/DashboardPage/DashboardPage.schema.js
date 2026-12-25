import { emptyStateSchema } from '@/materials/components/EmptyState/EmptyState.schema';
import { dashboardHeaderSchema } from '@/materials/dashboard/DashboardHeader/DashboardHeader.schema';
import { queryContentSchema } from '@/materials/dashboard/QueryContent/QueryContent.schema';

const { modules, ownModule, ...header } = dashboardHeaderSchema.properties;
const pageProperties = {
	...header,
	currentPath: {
		description: 'The address with its query, so the header marks a tab that is in it (&deel=). Defaults to the path.',
		type: 'string',
	},
	className: {
		description: 'The page\'s root class, which its stylesheet styles under. Defaults to none, for a page with nothing to style.',
		type: 'string',
	},
};

export const dashboardPageSchema = {
	title: 'DashboardPage',
	description: 'What every page takes: for its header what a DashboardHeader takes, but the modules and the "Jij" module, which the page reads itself, and its own currentPath; and its root class.',
	anyOf: [
		{
			description: 'A page without data (Apps, a page whose screen is not built yet): no query, so nothing to wait for or to retry.',
			type: 'object',
			additionalProperties: false,
			required: ['children'],
			properties: {
				...pageProperties,
				children: {
					description: 'The page itself, shown at once.',
					kind: 'node',
				},
			},
		},
		{
			description: 'A page with data: its query, and the page drawn from that data once it has loaded.',
			type: 'object',
			additionalProperties: false,
			required: ['query', 'failedText', 'children'],
			properties: {
				...pageProperties,
				query: {
					...queryContentSchema.properties.query,
					description: 'The page\'s data, from the query beside its loader (notificationsQuery() in notifications.ts); null for a detail that does not exist.',
				},
				failedText: {
					description: 'What did not load, said under the header with a retry ("Je meldingen zijn niet geladen.").',
					type: 'string',
				},
				missing: {
					...emptyStateSchema,
					description: 'What a detail that does not exist shows under the header, with Amelia peeking.',
				},
				loadingShape: {
					description: 'The shape of the page while its first load runs, so every block waits in its place: \'cards\', a few cards under each other, as most pages; or \'inbox\', the rows of a list beside an open conversation, as "Berichten › Mail" and "Formulieren".',
					enum: ['cards', 'inbox'],
				},
				children: {
					description: 'The page itself, given its data once it has loaded.',
					kind: 'function',
				},
				heroContent: {
					description: 'What stands on the page colour under a \'hero\' header, given the same data once it has loaded, such as the coming events on a member\'s Start; a standard card in it is white, as the page colour\'s cards are. Only with the header\'s look \'hero\'.',
					kind: 'function',
				},
			},
		},
	],
};
