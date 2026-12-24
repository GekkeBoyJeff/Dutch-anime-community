export const dashboardPanelSchema = {
	title: 'DashboardPanel',
	type: 'object',
	additionalProperties: false,
	required: ['children'],
	properties: {
		children: {
			description: 'What stands in the panel: the page (DashboardPage), or the frame\'s message.',
			kind: 'node',
		},
	},
};
