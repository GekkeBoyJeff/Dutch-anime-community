// What: what DAC can do at a convention, a stand and events, as the dashboard writes them: each its Dutch name, the
// line under it in the dialog and the colour of its tag; and what one convention does, as a list and in words.
// Why: the list of Cons (its tags, its filter and the line on a phone), a convention's header, the search and the
// dialog that makes or changes one all name them; one list keeps the words and the colours the same everywhere. The
// database keeps them as two columns, has_stand and has_events, of which at least one is on.
// Use: CONVENTION_ACTIVITIES.stand.label → "Stand"; formatConventionActivities(['stand', 'events']) → "Stand en events".

// What DAC can do at a convention, in the order the dialog, the tags and the filter show them: a stand of its own on
// the show floor, and events in the con's rooms.
export const CONVENTION_ACTIVITY_KEYS = ['stand', 'events'];

// The things DAC can do at a convention, by key, as the dashboard shows them.
// label: Its name: "Stand".
// description: What it means, under its name in the dialog: "Een eigen plek op de beursvloer".
// tone: The colour of its tag in the list and the header.
//   A tone of Tag.
export const CONVENTION_ACTIVITIES = {
	stand: {
		label: 'Stand',
		description: 'Een eigen plek op de beursvloer',
		tone: 'butter',
	},
	events: {
		label: 'Events',
		description: 'Panels, een quiz of een meetup in de zalen',
		tone: 'purple',
	},
};

// What a convention does, from its two columns: ['stand', 'events'] when both are on.
export const getConventionActivities = (convention) => {
	const activities = [];

	if (convention.has_stand) {
		activities.push('stand');
	}

	if (convention.has_events) {
		activities.push('events');
	}

	return activities;
};

// What a convention does, in words: the one thing it does ("Stand", "Events"), or "Stand en events" for both.
export const formatConventionActivities = (activities) => {
	const [first] = activities;

	if (first && activities.length === 1) {
		return CONVENTION_ACTIVITIES[first].label;
	}

	return 'Stand en events';
};
