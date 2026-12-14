// SignUpCard is the card on an event's page where a member signs up, sees that they are on the list or the waiting list,
// adds the event to their calendar and cancels. Each step asks in a dialog, which on a phone is a sheet that slides up.

import { useState } from 'react';

import type { LoadedEvent } from '@/data/events/events';
import { useCancelSignup, useSignUp, useTakeOfferedSpot } from '@/data/events/signups';
import { classNames } from '@/lib/classNames';
import { downloadFile } from '@/lib/downloadFile';
import { buildCalendarFile } from '@/lib/events/buildCalendarFile';
import { EVENT_TERMS_URL } from '@/lib/events/buildEventUrls';
import { formatContribution } from '@/lib/events/formatContribution';
import { formatDate } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import DateTile from '@/materials/basics/DateTile/DateTile';
import Icon from '@/materials/basics/Icon/Icon';
import Link from '@/materials/basics/Link/Link';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import Modal from '@/materials/components/Modal/Modal';
import type { Tables } from '@/types/database.types';

// Which sheet is open: the question before signing up, "it is full", taking a spot offered to you, "you are on it",
// or the question before cancelling.
export type SignUpSheet = 'sign-up' | 'full' | 'take' | 'signed-up' | 'cancel';

// Where the viewer stands with an event's sign-up, which decides what the card and the page's button in the tab bar
// show: a draft or a past event takes none, then the viewer's own place on its list, or for someone not on it whether
// signing up is closed (full without a waiting list) or open (a spot left, or a waiting list to join).
export type SignUpState = 'draft' | 'past' | 'signed_up' | 'waitlist' | 'offered' | 'closed' | 'open';

export const getSignUpState = (loaded: LoadedEvent): SignUpState => {
	if (loaded.event.status === 'concept') {
		return 'draft';
	}

	if (loaded.isPast) {
		return 'past';
	}

	if (loaded.ownStatus) {
		return loaded.ownStatus;
	}

	if (loaded.isFull && !loaded.event.has_waitlist) {
		return 'closed';
	}

	return 'open';
};

export type SignUpCardProps = {
	// The event, with the viewer's own place on its list.
	loadedEvent: LoadedEvent;
	// The exact address, when the viewer may read it (a spot, or edit access). Defaults to none: the place shows.
	address?: string;
	// The programme, for the notes in the calendar.
	programme: Tables<'programme_items'>[];
	// The sheet that is open. The page keeps it, because below the desktop width its button in the tab bar opens the
	// same sheets. Defaults to none: no sheet open.
	sheet?: SignUpSheet;
	// Called with the sheet to open, or undefined to close it.
	onSheetChange: (sheet?: SignUpSheet) => void;
};

const HOUR = 60 * 60 * 1000;

// Hands the event to the browser as a calendar file: on a phone it opens in the calendar app, on a computer it
// downloads.
const downloadCalendarFile = (loadedEvent: LoadedEvent, address: string | undefined, programme: Tables<'programme_items'>[]) => {
	const file = new Blob([buildCalendarFile(loadedEvent, address, programme)], { type: 'text/calendar' });

	downloadFile(file, `${loadedEvent.event.slug}.ics`);
};

// The question before cancelling: a spot, a place on the waiting list, or a spot offered to you.
const buildCancelSheet = (loadedEvent: LoadedEvent) => {
	if (loadedEvent.ownStatus === 'waitlist') {
		return {
			title: 'Van de wachtlijst af?',
			description: 'Je staat dan niet meer op de wachtlijst. Wil je later toch, meld je dan gewoon opnieuw aan.',
			confirmLabel: 'Van de wachtlijst af',
		};
	}

	if (loadedEvent.ownStatus === 'offered') {
		return {
			title: 'De plek laten gaan?',
			description: 'De plek gaat dan naar de volgende op de wachtlijst. Wil je later toch, meld je dan gewoon opnieuw aan.',
			confirmLabel: 'Laat maar',
		};
	}

	return {
		title: `Afmelden voor ${loadedEvent.event.name}?`,
		description: 'Je bent dan niet meer aangemeld. Wie bovenaan de wachtlijst staat, krijgt 24 uur om je plek te nemen. Wil je later toch, meld je dan gewoon opnieuw aan.',
		confirmLabel: 'Afmelden',
	};
};

type ContributionNoteProps = {
	// What it costs ("€ 3,00 · aan de deur").
	contribution: string;
};

// The contribution as a reminder in a sheet, beside a euro sign.
const ContributionNote = ({ contribution }: ContributionNoteProps) => (
	<p className="sign-up-card-sheet-note">
		<Icon name="euro" />
		<span className="body is-small">{`Bijdrage ${contribution}.`}</span>
	</p>
);

// The terms for events, in the sheets where signing up or joining the waiting list is confirmed, so they are there
// before you agree to them. They open in a new tab, so the sheet stays.
const TermsLink = () => (
	<p className="body is-small">
		<Link
			value="Voorwaarden voor events"
			url={EVENT_TERMS_URL}
			target="_blank"
		/>
	</p>
);

type SignUpSheetsProps = {
	// The event, with the viewer's own place on its list.
	loadedEvent: LoadedEvent;
	// The exact address, for the calendar file. Defaults to none: the place goes in.
	address?: string;
	// The programme, for the notes in the calendar.
	programme: Tables<'programme_items'>[];
	// The sheet that is open. Defaults to none.
	sheet?: SignUpSheet;
	// The hours left to take an offered spot.
	offerHoursLeft: number;
	// Called with the sheet to open, or undefined to close it.
	onSheetChange: (sheet?: SignUpSheet) => void;
};

// The five sheets: signing up, the waiting list when it is full, taking an offered spot, "Je staat erop!" and the
// question before cancelling. Each confirm saves here.
const SignUpSheets = ({
	loadedEvent,
	address,
	programme,
	sheet,
	offerHoursLeft,
	onSheetChange,
}: SignUpSheetsProps) => {
	const { event } = loadedEvent;
	const signUp = useSignUp();
	const takeSpot = useTakeOfferedSpot();
	const cancelSignup = useCancelSignup();
	const cancelSheet = buildCancelSheet(loadedEvent);
	// What it costs, as a reminder in the sheets; nothing when it is free.
	const contribution = event.contribution && formatContribution(event.contribution, event.contribution_cents);
	const day = formatDate(loadedEvent.startsAt, 'weekdayShortDay');
	const times = loadedEvent.endsAt
		? `${formatDate(loadedEvent.startsAt, 'time')} – ${formatDate(loadedEvent.endsAt, 'time')}`
		: formatDate(loadedEvent.startsAt, 'time');

	const handleClose = () => onSheetChange(undefined);

	// A spot opens "Je staat erop!"; the waiting list says so in a toast.
	const handleSignUp = () => signUp.mutate(event.id, {
		onSuccess: (status) => onSheetChange(status === 'signed_up' ? 'signed-up' : undefined),
	});

	// When taking the spot fails, the offer may have run out, so the sheet that offers it closes.
	const handleTakeSpot = () => takeSpot.mutate(event.id, {
		onSuccess: () => onSheetChange('signed-up'),
		onError: handleClose,
	});

	const handleCancel = () => cancelSignup.mutate(loadedEvent, {
		onSuccess: handleClose,
	});

	// "Je staat erop!" opens once the event has loaded again after signing up, so the address is there by then.
	const handleAddToCalendar = () => {
		downloadCalendarFile(loadedEvent, address, programme);
		handleClose();
	};

	return (
		<>
			<Modal
				open={sheet === 'sign-up'}
				className="sign-up-card-sheet"
				onClose={handleClose}
				title={`Aanmelden voor ${event.name}`}
				text={event.kind === 'meetup'
					? 'Je staat er dan meteen op. Het adres zie je daarna op de pagina.'
					: 'Je staat er dan meteen op.'}
				confirmLabel="Aanmelden"
				isConfirmPending={signUp.isPending}
				onConfirm={handleSignUp}
			>
				<p className="sign-up-card-sheet-when">
					<DateTile
						day={formatDate(loadedEvent.startsAt, 'dayNumber')}
						month={formatDate(loadedEvent.startsAt, 'shortMonth')}
					/>
					<span className="sign-up-card-sheet-when-text">
						<span className="body">{day.charAt(0).toUpperCase() + day.slice(1)}</span>
						<span className="body is-small sign-up-card-sheet-when-sub">{[event.place, times].filter(Boolean).join(' · ')}</span>
					</span>
				</p>
				{contribution && <ContributionNote contribution={contribution} />}
				<TermsLink />
			</Modal>

			<Modal
				open={sheet === 'full'}
				onClose={handleClose}
				title={`${event.name} is vol`}
				text={`Er zijn ${event.signup_limit} plekken en ze zijn bezet. Komt er een plek vrij, dan krijg je een melding en 24 uur om hem te nemen.`}
				confirmLabel="Op de wachtlijst"
				isConfirmPending={signUp.isPending}
				onConfirm={handleSignUp}
			>
				<TermsLink />
			</Modal>

			<Modal
				open={sheet === 'take'}
				className="sign-up-card-sheet"
				onClose={handleClose}
				title={`Plek nemen voor ${event.name}`}
				text={`Er is een plek vrijgekomen. Je hebt nog ${offerHoursLeft} uur om hem te nemen.`}
				confirmLabel="Plek nemen"
				isConfirmPending={takeSpot.isPending}
				onConfirm={handleTakeSpot}
			>
				{contribution && <ContributionNote contribution={contribution} />}
			</Modal>

			<Modal
				open={sheet === 'signed-up'}
				className="sign-up-card-sheet"
				onClose={handleClose}
				title="Je staat erop!"
				text="Het adres staat nu op de pagina. De dag ervoor krijg je een herinnering."
				cancelLabel="Klaar"
				confirmLabel="Zet in je agenda"
				confirmIcon="calendar-plus"
				onConfirm={handleAddToCalendar}
			>
				{contribution && <ContributionNote contribution={contribution} />}
			</Modal>

			<Modal
				open={sheet === 'cancel'}
				onClose={handleClose}
				title={cancelSheet.title}
				text={cancelSheet.description}
				cancelLabel="Toch blijven"
				confirmLabel={cancelSheet.confirmLabel}
				isConfirmPending={cancelSignup.isPending}
				onConfirm={handleCancel}
			/>
		</>
	);
};

// Signing up asks no questions, only shows the contribution as a reminder and links to the terms for events; when it is
// full, it offers the waiting list.
// A free spot is offered to the first who waits, who has 24 hours to take it (take_offered_spot) or let it go; until
// then it counts as taken. When the team chose no waiting list, a full event just says so. Below the desktop width the
// button to sign up, take the spot or cancel is the page's button in the tab bar instead, so the card leaves it out
// there, and is not shown at all when that button is all it has.
const SignUpCard = ({
	loadedEvent,
	address,
	programme,
	sheet,
	onSheetChange,
}: SignUpCardProps) => {
	const { event } = loadedEvent;
	const state = getSignUpState(loadedEvent);
	// When the offered spot runs out, as it was when the page loaded: "nog 23 uur", at least 1.
	const [offerHoursLeft] = useState(() => {
		if (!loadedEvent.ownOfferExpiresAt) {
			return 0;
		}

		return Math.max(Math.ceil((loadedEvent.ownOfferExpiresAt.getTime() - Date.now()) / HOUR), 1);
	});

	if (state === 'draft') {
		return (
			<Card
				variant="filled"
				className="sign-up-card"
			>
				<p className="body is-small">Aanmelden kan zodra het gepubliceerd is.</p>
			</Card>
		);
	}

	if (state === 'past') {
		return (
			<Card
				variant="filled"
				className="sign-up-card"
			>
				<p className="body is-small">Dit evenement is afgelopen.</p>
			</Card>
		);
	}

	const isOnlyTheButton = state === 'open' && !loadedEvent.isFull;

	return (
		<Card
			variant="filled"
			className={classNames('sign-up-card', isOnlyTheButton && 'is-hidden')}
		>
			{state === 'signed_up' && (
				<>
					<Tag
						value="Je bent aangemeld"
						tone="good"
						isPill
					/>
					<p className="sign-up-card-address">
						<Icon name="map-pin" />
						{address ?? event.place}
					</p>
					<Button
						variant="outline"
						value="In je agenda"
						icon="calendar-plus"
						isWide
						onClick={() => downloadCalendarFile(loadedEvent, address, programme)}
					/>
					<Button
						variant="outline"
						value="Afmelden"
						isWide
						onClick={() => onSheetChange('cancel')}
						className="is-hidden"
					/>
				</>
			)}

			{state === 'waitlist' && (
				<>
					<Tag
						value={`Wachtlijst · plek ${loadedEvent.ownPlace}`}
						tone="yellow"
						isPill
					/>
					<p className="body is-small">Komt er een plek vrij, dan krijg je een melding en 24 uur om hem te nemen.</p>
					<Button
						variant="outline"
						value="Van de wachtlijst af"
						isWide
						onClick={() => onSheetChange('cancel')}
						className="is-hidden"
					/>
				</>
			)}

			{state === 'offered' && (
				<>
					<Tag
						value={`Er is een plek voor je · nog ${offerHoursLeft} uur`}
						tone="good"
						isPill
					/>
					<p className="body is-small">Neem hem binnen 24 uur, anders gaat hij naar de volgende op de wachtlijst.</p>
					<Button
						value="Plek nemen"
						isWide
						onClick={() => onSheetChange('take')}
						className="is-hidden"
					/>
					<Button
						variant="outline"
						value="Laat maar"
						isWide
						onClick={() => onSheetChange('cancel')}
					/>
				</>
			)}

			{state === 'closed' && (
				<>
					<Tag
						value="Vol"
						tone="yellow"
						isPill
					/>
					<p className="body is-small">Alle plekken zijn bezet. Aanmelden is gesloten.</p>
				</>
			)}

			{state === 'open' && (
				<>
					{loadedEvent.isFull && (
						<Tag
							value={`Vol · ${loadedEvent.waiting} op de wachtlijst`}
							tone="yellow"
							isPill
						/>
					)}
					<Button
						value="Aanmelden"
						isWide
						onClick={() => onSheetChange(loadedEvent.isFull ? 'full' : 'sign-up')}
						className="is-hidden"
					/>
				</>
			)}

			<SignUpSheets
				loadedEvent={loadedEvent}
				address={address}
				programme={programme}
				sheet={sheet}
				offerHoursLeft={offerHoursLeft}
				onSheetChange={onSheetChange}
			/>
		</Card>
	);
};

export default SignUpCard;
