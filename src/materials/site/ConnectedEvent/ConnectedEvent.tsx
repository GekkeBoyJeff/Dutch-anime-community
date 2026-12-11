'use client';

import { useRouter } from 'next/navigation';

import { useWhoGoes } from '@/data/events/useWhoGoes';
import type { WhoGoes } from '@/data/events/whoGoes';
import { getSession } from '@/data/me/session';
import type { EventDetailProps } from '@/materials/contentBlocks/EventDetail/EventDetail';
import EventDetail from '@/materials/contentBlocks/EventDetail/EventDetail';

// ConnectedEvent is an event's EventDetail block on its own page, with who goes and the places left asked again in the
// browser, and an "Ik ga" that signs in first when needed. The page is built ahead of time, so "who goes" and "places
// left" would be stale: the browser loads them a moment later ('use client': this runs in the browser, where the session
// lives too). Until then the ticket says the number of places the host set.

export type ConnectedEventProps = {
	// The event, as the page hands it over.
	event: EventDetailProps;
	// The address of this event's page, to come back to after signing in.
	path: string;
	// Where a member who is signed in signs up: the event in the dashboard, whose sign-up card handles the places and
	// the waiting list.
	signUpUrl: string;
};

// "a, b en c".
const AND_LIST_FORMAT = new Intl.ListFormat('nl-NL', { type: 'conjunction' });

// Who goes: the first two who show their name, then the rest counted ("Noor, Daan en 22 anderen gaan"). Without a
// name to show, only the number.
const formatGoingSentence = (live: WhoGoes): string => {
	const names = live.faces.slice(0, 2).map((face) => face.name);
	const others = live.going - names.length;

	if (names.length === 0) {
		return live.going === 1 ? '1 persoon gaat' : `${live.going} mensen gaan`;
	}

	if (others === 0) {
		return `${AND_LIST_FORMAT.format(names)} ${names.length === 1 ? 'gaat' : 'gaan'}`;
	}

	return `${AND_LIST_FORMAT.format([...names, `${others} ${others === 1 ? 'ander' : 'anderen'}`])} gaan`;
};

// "Nog 8 plekken", "Nog 1 plek" or "Vol".
const formatPlacesLeft = (placesLeft: number): string => {
	if (placesLeft === 0) {
		return 'Vol';
	}

	return placesLeft === 1 ? 'Nog 1 plek' : `Nog ${placesLeft} plekken`;
};

// "Ik ga" takes a member who is signed in to the event in the dashboard to sign up there, and anyone else to /login
// first, then back here (?terug=).
const ConnectedEvent = ({
	event,
	path,
	signUpUrl,
}: ConnectedEventProps) => {
	const router = useRouter();
	const slug = path.split('/').filter(Boolean).at(-1) ?? '';
	const live = useWhoGoes([slug]).get(slug);
	const placesText = live?.placesLeft === undefined ? undefined : formatPlacesLeft(live.placesLeft);

	// The session is kept in the browser, so this asks no server; without one (or when reading it fails) you log in.
	const handleSignUp = async () => {
		const { data, error } = await getSession();

		router.push(!error && data.session ? signUpUrl : `/login/?terug=${encodeURIComponent(path)}`);
	};

	return (
		<EventDetail
			{...event}
			ticket={event.ticket && placesText ? { ...event.ticket, title: placesText } : event.ticket}
			phoneBar={event.phoneBar && placesText
				? {
					...event.phoneBar,
					line: `${event.phoneBar.line} · ${placesText.toLowerCase()}`,
				}
				: event.phoneBar}
			going={live && live.going > 0
				? {
					items: live.faces,
					value: formatGoingSentence(live),
				}
				: event.going}
			onSignUp={handleSignUp}
		/>
	);
};

export default ConnectedEvent;
