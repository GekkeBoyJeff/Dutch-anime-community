'use client';

// 'use client' makes this component also run in the browser: it signs the member up there and makes the calendar file.

import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import { buildEventSiteUrl } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import DateTile from '@/materials/basics/DateTile/DateTile';
import Icon from '@/materials/basics/Icon/Icon';
import Tag from '@/materials/basics/Tag/Tag';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import type { Database } from '@/types/database.types';

// The card on an event's page where a member signs up, sees that they are on the list or the waiting list, adds the
// event to their calendar and cancels. Each step asks in a dialog, which on a phone is a sheet that slides up.

type ProgrammeItem = Database['public']['Tables']['programme_items']['Row'];

// Which sheet is open: the question before signing up, "it is full", taking a spot offered to you, "you are on it",
// or the question before cancelling.
export type SignUpSheet = 'sign-up' | 'full' | 'take' | 'signed-up' | 'cancel';

type SignUpCardProps = {
	// The event, with the viewer's own place on its list.
	loadedEvent: LoadedEvent;
	// The exact address, when the viewer may read it (a spot, or edit access). Defaults to none: the place shows.
	address?: string;
	// The programme, for the notes in the calendar.
	programme: ProgrammeItem[];
	// The sheet that is open. The page keeps it, because on a phone its bar at the bottom opens the same sheets.
	// Defaults to none: no sheet open.
	sheet?: SignUpSheet;
	// Called with the sheet to open, or undefined to close it.
	onSheetChange: (sheet?: SignUpSheet) => void;
	// Called after signing up or cancelling, so the page loads the new numbers and the address.
	onChange: () => void;
};

const LONG_DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
});
const MONTH_FORMAT = new Intl.DateTimeFormat('nl-NL', { month: 'short' });
const HOUR = 60 * 60 * 1000;
const TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	hour: '2-digit',
	minute: '2-digit',
});

// A calendar file lists times in UTC as 20261129T120000Z.
const toCalendarTime = (date: Date): string => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

// A comma, a semicolon, a backslash and a new line have a meaning of their own in a calendar file, so they are escaped.
const escapeCalendarText = (text: string): string => text
	.replace(/\\/g, '\\\\')
	.replace(/;/g, '\\;')
	.replace(/,/g, '\\,')
	.replace(/\n/g, '\\n');

// Makes the event a calendar file (.ics) and hands it to the browser: on a phone it opens in the calendar app, on a
// computer it downloads. It holds the time, the address and a description (the contribution, the programme, the
// link), and a reminder the day before. A weekly event repeats every week.
const downloadCalendarFile = (loadedEvent: LoadedEvent, address: string | undefined, programme: ProgrammeItem[]) => {
	const { event } = loadedEvent;
	const TWO_HOURS = 2 * 60 * 60 * 1000;
	const endsAt = loadedEvent.endsAt ?? new Date(loadedEvent.startsAt.getTime() + TWO_HOURS);
	const programmeLine = programme.map((item) => `${item.starts_at.slice(0, 5)} ${item.title}`).join(' · ');
	const notes = [
		event.contribution && `Bijdrage ${event.contribution}`,
		event.bring_along && `Meenemen: ${event.bring_along}`,
		programmeLine,
		buildEventSiteUrl(event.slug),
	].filter(Boolean).join('\n');
	const lines = [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		'PRODID:-//Dutch Anime Community//Dashboard//NL',
		'BEGIN:VEVENT',
		`UID:event-${event.id}@dutchanimecommunity.nl`,
		`DTSTAMP:${toCalendarTime(new Date())}`,
		`DTSTART:${toCalendarTime(loadedEvent.startsAt)}`,
		`DTEND:${toCalendarTime(endsAt)}`,
		event.is_weekly ? 'RRULE:FREQ=WEEKLY' : '',
		`SUMMARY:${escapeCalendarText(`${event.name} · DAC`)}`,
		`LOCATION:${escapeCalendarText(address ?? event.place ?? '')}`,
		`DESCRIPTION:${escapeCalendarText(notes)}`,
		`URL:${buildEventSiteUrl(event.slug)}`,
		'BEGIN:VALARM',
		'TRIGGER:-P1D',
		'ACTION:DISPLAY',
		`DESCRIPTION:${escapeCalendarText(event.name)}`,
		'END:VALARM',
		'END:VEVENT',
		'END:VCALENDAR',
	].filter(Boolean);
	// A calendar file ends every line with CR LF.
	const file = new Blob([`${lines.join('\r\n')}\r\n`], { type: 'text/calendar' });
	const link = document.createElement('a');

	link.href = URL.createObjectURL(file);
	link.download = `${event.slug}.ics`;
	link.click();
	URL.revokeObjectURL(link.href);
};

// Signing up asks no questions, only shows the contribution as a reminder; when it is full, it offers the waiting list.
// The database decides who gets a spot (sign_up), so two people can never take the last one together. A free spot is
// offered to the first who waits, who has 24 hours to take it (take_offered_spot) or let it go; until then it counts as
// taken. When the team chose no waiting list, a full event just says so. On a phone the button to sign up, take the
// spot or cancel is in the page's bar at the bottom instead, so the card leaves it out there, and is not shown at all
// when that button is all it has.
const SignUpCard = ({
	loadedEvent,
	address,
	programme,
	sheet,
	onSheetChange,
	onChange,
}: SignUpCardProps) => {
	const { event } = loadedEvent;
	const { isFull } = loadedEvent;
	const isOnlyTheButton = event.status === 'published' && !loadedEvent.isPast && !loadedEvent.ownStatus && !isFull;
	// When the offered spot runs out, as it was when the page loaded: "nog 23 uur", at least 1.
	const [offerHoursLeft] = useState(() => {
		if (!loadedEvent.ownOfferExpiresAt) {
			return 0;
		}

		return Math.max(Math.ceil((loadedEvent.ownOfferExpiresAt.getTime() - Date.now()) / HOUR), 1);
	});
	const day = LONG_DATE_FORMAT.format(loadedEvent.startsAt);
	const times = loadedEvent.endsAt
		? `${TIME_FORMAT.format(loadedEvent.startsAt)} – ${TIME_FORMAT.format(loadedEvent.endsAt)}`
		: TIME_FORMAT.format(loadedEvent.startsAt);

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			onSheetChange(undefined);
		}
	};

	const handleSignUp = async () => {
		const { data, error } = await getSupabase().rpc('sign_up', { target_event: event.id });

		if (error) {
			onSheetChange(undefined);
			notify({
				title: 'Aanmelden lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		if (data === 'signed_up') {
			onSheetChange('signed-up');
		} else {
			onSheetChange(undefined);
			notify({ title: 'Je staat op de wachtlijst. Komt er een plek vrij, dan krijg je een melding en 24 uur om hem te nemen.' });
		}

		onChange();
	};

	const handleTakeSpot = async () => {
		const { error } = await getSupabase().rpc('take_offered_spot', { target_event: event.id });

		if (error) {
			onSheetChange(undefined);
			// 23514 is Postgres's check_violation, which take_offered_spot raises when the 24 hours have passed.
			notify({
				title: error.code === '23514'
					? 'De 24 uur zijn voorbij. De plek ging naar de volgende op de wachtlijst.'
					: 'De plek nemen lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			onChange();
			return;
		}

		onSheetChange('signed-up');
		onChange();
	};

	const handleCancel = async () => {
		const isOnWaitlist = loadedEvent.ownStatus === 'waitlist';
		const isOffered = loadedEvent.ownStatus === 'offered';
		const { data: nextInLine, error } = await getSupabase().rpc('cancel_signup', { target_event: event.id });

		onSheetChange(undefined);

		if (error) {
			notify({
				title: 'Afmelden lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		if (isOnWaitlist) {
			notify({ title: 'Je staat niet meer op de wachtlijst.' });
		} else if (isOffered) {
			notify({ title: nextInLine ? `De plek gaat naar ${nextInLine}.` : 'Je hebt de plek laten gaan.' });
		} else {
			notify({ title: nextInLine ? `Je bent afgemeld. ${nextInLine} krijgt 24 uur om je plek te nemen.` : 'Je bent afgemeld.' });
		}

		onChange();
	};

	// The question before cancelling: a spot, a place on the waiting list, or a spot offered to you.
	let cancelSheet = {
		title: `Afmelden voor ${event.name}?`,
		description: 'Je bent dan niet meer aangemeld. Wie bovenaan de wachtlijst staat, krijgt 24 uur om je plek te nemen. Wil je later toch, meld je dan gewoon opnieuw aan.',
		confirmLabel: 'Afmelden',
	};

	if (loadedEvent.ownStatus === 'waitlist') {
		cancelSheet = {
			title: 'Van de wachtlijst af?',
			description: 'Je staat dan niet meer op de wachtlijst. Wil je later toch, meld je dan gewoon opnieuw aan.',
			confirmLabel: 'Van de wachtlijst af',
		};
	} else if (loadedEvent.ownStatus === 'offered') {
		cancelSheet = {
			title: 'De plek laten gaan?',
			description: 'De plek gaat dan naar de volgende op de wachtlijst. Wil je later toch, meld je dan gewoon opnieuw aan.',
			confirmLabel: 'Laat maar',
		};
	}

	// Right after signing up the page may not have the address yet, so it is read here once more.
	const handleAddToCalendar = async () => {
		const { data } = await getSupabase().from('event_addresses').select('address').eq('event_id', event.id).maybeSingle();

		downloadCalendarFile(loadedEvent, data?.address ?? address, programme);
		onSheetChange(undefined);
	};

	return (
		<div className={classNames('event-page-card event-sign-up sign-up-card', isOnlyTheButton && 'is-empty-on-phone')}>
			{event.status === 'concept' && (
				<p className="body is-small">Aanmelden kan zodra het gepubliceerd is.</p>
			)}

			{event.status === 'published' && loadedEvent.isPast && (
				<p className="body is-small">Dit evenement is afgelopen.</p>
			)}

			{event.status === 'published' && !loadedEvent.isPast && loadedEvent.ownStatus === 'signed_up' && (
				<>
					<Tag
						value="Je bent aangemeld"
						tone="good"
						isPill
					/>
					<p className="event-sign-up-address">
						<Icon name="map-pin" />
						{address ?? event.place}
					</p>
					<Button
						variant="outline"
						size="small"
						value="In je agenda"
						icon="calendar-plus"
						isWide
						onClick={() => downloadCalendarFile(loadedEvent, address, programme)}
					/>
					<Button
						variant="outline"
						size="small"
						value="Afmelden"
						isWide
						onClick={() => onSheetChange('cancel')}
						className="sign-up-card-main"
					/>
				</>
			)}

			{event.status === 'published' && !loadedEvent.isPast && loadedEvent.ownStatus === 'waitlist' && (
				<>
					<Tag
						value={`Wachtlijst · plek ${loadedEvent.ownPlace}`}
						tone="yellow"
						isPill
					/>
					<p className="body is-small">Komt er een plek vrij, dan krijg je een melding en 24 uur om hem te nemen.</p>
					<Button
						variant="outline"
						size="small"
						value="Van de wachtlijst af"
						isWide
						onClick={() => onSheetChange('cancel')}
						className="sign-up-card-main"
					/>
				</>
			)}

			{event.status === 'published' && !loadedEvent.isPast && loadedEvent.ownStatus === 'offered' && (
				<>
					<Tag
						value={`Er is een plek voor je · nog ${offerHoursLeft} uur`}
						tone="good"
						isPill
					/>
					<p className="body is-small">Neem hem binnen 24 uur, anders gaat hij naar de volgende op de wachtlijst.</p>
					<Button
						size="small"
						value="Plek nemen"
						isWide
						onClick={() => onSheetChange('take')}
						className="sign-up-card-main"
					/>
					<Button
						variant="outline"
						size="small"
						value="Laat maar"
						isWide
						onClick={() => onSheetChange('cancel')}
					/>
				</>
			)}

			{event.status === 'published' && !loadedEvent.isPast && !loadedEvent.ownStatus && isFull && !event.has_waitlist && (
				<>
					<Tag
						value="Vol"
						tone="yellow"
						isPill
					/>
					<p className="body is-small">Alle plekken zijn bezet. Aanmelden is gesloten.</p>
				</>
			)}

			{event.status === 'published' && !loadedEvent.isPast && !loadedEvent.ownStatus && (!isFull || event.has_waitlist) && (
				<>
					{isFull && (
						<Tag
							value={`Vol · ${loadedEvent.waiting} op de wachtlijst`}
							tone="yellow"
							isPill
						/>
					)}
					<Button
						size="small"
						value="Aanmelden"
						isWide
						onClick={() => onSheetChange(isFull ? 'full' : 'sign-up')}
						className="sign-up-card-main"
					/>
				</>
			)}

			<Modal
				open={sheet === 'sign-up'}
				onOpenChange={handleOpenChange}
				title={`Aanmelden voor ${event.name}`}
				text={event.kind === 'meetup'
					? 'Je staat er dan meteen op. Het adres zie je daarna op de pagina.'
					: 'Je staat er dan meteen op.'}
				content={(
					<div className="sign-up-sheet">
						<p className="sign-up-sheet-when">
							<DateTile
								day={String(loadedEvent.startsAt.getDate())}
								month={MONTH_FORMAT.format(loadedEvent.startsAt)}
							/>
							<span className="sign-up-sheet-when-text">
								<span className="body">{day.charAt(0).toUpperCase() + day.slice(1)}</span>
								<span className="body is-small">{[event.place, times].filter(Boolean).join(' · ')}</span>
							</span>
						</p>
						{event.contribution && (
							<p className="sign-up-sheet-note">
								<Icon name="euro" />
								<span className="body is-small">{`Bijdrage ${event.contribution}.`}</span>
							</p>
						)}
					</div>
				)}
				confirmLabel="Aanmelden"
				onConfirm={handleSignUp}
			/>

			<Modal
				open={sheet === 'full'}
				onOpenChange={handleOpenChange}
				title={`${event.name} is vol`}
				text={`Er zijn ${event.signup_limit} plekken en ze zijn bezet. Komt er een plek vrij, dan krijg je een melding en 24 uur om hem te nemen.`}
				confirmLabel="Op de wachtlijst"
				onConfirm={handleSignUp}
			/>

			<Modal
				open={sheet === 'take'}
				onOpenChange={handleOpenChange}
				title={`Plek nemen voor ${event.name}`}
				text={`Er is een plek vrijgekomen. Je hebt nog ${offerHoursLeft} uur om hem te nemen.`}
				content={event.contribution && (
					<div className="sign-up-sheet">
						<p className="sign-up-sheet-note">
							<Icon name="euro" />
							<span className="body is-small">{`Bijdrage ${event.contribution}.`}</span>
						</p>
					</div>
				)}
				confirmLabel="Plek nemen"
				onConfirm={handleTakeSpot}
			/>

			<Modal
				open={sheet === 'signed-up'}
				onOpenChange={handleOpenChange}
				title="Je staat erop!"
				text="Het adres staat nu op de pagina. De dag ervoor krijg je een herinnering."
				content={event.contribution && (
					<div className="sign-up-sheet">
						<p className="sign-up-sheet-note">
							<Icon name="euro" />
							<span className="body is-small">{`Bijdrage ${event.contribution}.`}</span>
						</p>
					</div>
				)}
				cancelLabel="Klaar"
				confirmLabel="Zet in je agenda"
				confirmIcon="calendar-plus"
				onConfirm={handleAddToCalendar}
			/>

			<Modal
				open={sheet === 'cancel'}
				onOpenChange={handleOpenChange}
				title={cancelSheet.title}
				text={cancelSheet.description}
				cancelLabel="Toch blijven"
				confirmLabel={cancelSheet.confirmLabel}
				onConfirm={handleCancel}
			/>
		</div>
	);
};

export default SignUpCard;
