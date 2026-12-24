'use client';

// 'use client': this runs in the browser, where the session lives too.

import { useRouter } from 'next/navigation';

import { getSession } from '@/data/session';
import { buildEventSitePath } from '@/lib/urls/buildEventUrls';
import type { EventDetailProps } from '@/materials/contentBlocks/EventDetail/EventDetail';
import EventDetail from '@/materials/contentBlocks/EventDetail/EventDetail';
import { useEventAddress } from '@/modules/events/data/useEventAddress';
import { useWhoGoes } from '@/modules/events/data/useWhoGoes';
import type { CalendarEvent, CalendarProgrammeItem } from '@/modules/events/lib/buildCalendarFile';
import { buildEventSignUp } from '@/modules/events/lib/buildEventSignUp';
import type { EventSignUpFacts } from '@/modules/events/lib/buildEventSignUp';
import { downloadCalendarFile } from '@/modules/events/lib/downloadCalendarFile';

export type ConnectedEventProps = {
	// The event, as the page hands it over.
	event: EventDetailProps;
	// What its sign-up is made from, to say it again with who goes now.
	signUp: EventSignUpFacts;
	// What "In je agenda" puts in a calendar: the event and its programme.
	calendar: CalendarEvent;
	calendarProgramme: CalendarProgrammeItem[];
};

/**
 * ConnectedEvent is an event's EventDetail block on its own page, with its sign-up asked again in the browser: the
 * places left, the waiting list, who goes, and your own place, with the address and "In je agenda" when you go. The
 * page is built ahead of time, so these would be stale: the browser loads them a moment later. Until then the page
 * shows what was built.
 *
 * "Ik ga" takes a member who is signed in to the event in the dashboard to sign up there, and anyone else to /login
 * first, then back here (?terug=). For who goes, the same button puts the event in their calendar.
 */
const ConnectedEvent = ({
	event,
	signUp,
	calendar,
	calendarProgramme,
}: ConnectedEventProps) => {
	const router = useRouter();
	const { id, slug } = calendar.event;
	const live = useWhoGoes([slug]).get(slug);
	const isGoing = live?.ownStatus === 'signed_up';
	const address = useEventAddress(id, isGoing);

	// The session is kept in the browser, so this asks no server; without one (or when reading it fails) you log in.
	const handleSignUp = async () => {
		const { data, error } = await getSession();

		router.push(!error && data.session ? signUp.manageUrl : `/login/?terug=${encodeURIComponent(buildEventSitePath(slug))}`);
	};

	const handleAddToCalendar = () => {
		downloadCalendarFile(calendar, address, calendarProgramme);
	};

	return (
		<EventDetail
			{...event}
			{...(live && buildEventSignUp(signUp, live, address))}
			onAction={isGoing ? handleAddToCalendar : handleSignUp}
		/>
	);
};

export default ConnectedEvent;
