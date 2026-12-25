// What: the Dutch name of each kind of event, as a member reads it ("Meetup", "Con"), and its icon; where an event is,
// with "Online" in front for one in Discord; and the picture of its kind for an event without a photo.
// Why: the dashboard's event lists, an event's page, its preview, Start's cards, the plan form, "Geld" and the site's
// event rows all name the kind of an event, its place and its picture; written once, they read the same everywhere.
// Use: EVENT_KIND_LABELS[event.kind] → "Meetup"; <Icon name={EVENT_KIND_ICONS[event.kind]} />;
// formatEventPlace(event.kind, event.place) → "Online · Discord #bioscoop";
// <PhotoPlaceholder name={getEventPlaceholder(event.kind)} />

export const EVENT_KIND_LABELS = {
	online: 'Online',
	meetup: 'Meetup',
	con: 'Con',
};

// The icon of each kind: on the choice of a kind in the plan form, and in an event list for one without a photo.
export const EVENT_KIND_ICONS = {
	online: 'tv',
	meetup: 'users',
	con: 'ticket',
};

// Where an event is: one online is always "Online", followed by its channel when it has one ("Online · Discord
// #bioscoop"); any other its place ("Den Haag"), or '' without one.
export const formatEventPlace = (kind, place) => {
	if (kind === 'online') {
		return place ? `Online · ${place}` : 'Online';
	}

	return place ?? '';
};

// The picture of an event without a photo: a TV for one online, Amelia for any other.
export const getEventPlaceholder = (kind) => (
	kind === 'online' ? 'online' : 'creative'
);
