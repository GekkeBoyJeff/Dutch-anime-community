'use client';

// 'use client' makes this dialog also run in the browser: it keeps the colour, reason and topic being chosen in state.

import { useState } from 'react';

import { formatWhen } from '@/lib/formatWhen';
import type { Standing } from '@/lib/getStanding';
import { getSupabase } from '@/lib/supabase';
import Alert from '@/materials/basics/Alert/Alert';
import Icon from '@/materials/basics/Icon/Icon';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

import type { DossierMember, DossierTicket } from './loadDossier';

// The dialog "Warn geven", from a dossier: yellow or red, the reason, and what it is about (one of this member's
// tickets or a pasted Discord link).

type WarnColour = 'yellow' | 'red';

type WarnDialogProps = {
	// The member who gets the warn.
	member: DossierMember;
	// Where they stand now, for the line about what this warn adds up to.
	standing: Standing;
	// The tickets this member was in, newest first: a warn is about one of them, or about a message in Discord.
	tickets: DossierTicket[];
	// The ticket the dossier was opened from: then the warn is about that one, without a choice. Defaults to none.
	fixedTicket?: DossierTicket;
	// Called when the dialog closes without a warn.
	onClose: () => void;
	// Called after the warn is given, with whether a second red now counts and the ticket it was about.
	onGiven: (isBanSuggested: boolean, ticket?: DossierTicket) => void;
};

// How many of the member's tickets the dialog offers; older ones are rarely what a new warn is about.
const TICKET_CHOICES = 3;

// A link to one message in Discord, as "Copy Message Link" gives it. The database checks the same.
const DISCORD_LINK = /^https:\/\/(ptb\.|canary\.)?discord(app)?\.com\/channels\//;

const MONTH_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	month: 'long',
	year: 'numeric',
});

// It says ahead when two yellows will become a red. give_warn() does the rest in the database: the count, the push for
// the member, the DM for Amelia.
const WarnDialog = ({
	member,
	standing,
	tickets,
	fixedTicket,
	onClose,
	onGiven,
}: WarnDialogProps) => {
	const [colour, setColour] = useState<WarnColour>('yellow');
	const [reason, setReason] = useState('');
	const [topic, setTopic] = useState(tickets[0] ? String(tickets[0].id) : 'link');
	const [link, setLink] = useState('');
	const [isSaving, setIsSaving] = useState(false);
	const chosenTicket = fixedTicket ?? tickets.find((ticket) => String(ticket.id) === topic);
	const isLinkChosen = !fixedTicket && topic === 'link';
	const isComplete = reason.trim() !== '' && (isLinkChosen ? DISCORD_LINK.test(link.trim()) : chosenTicket !== undefined);
	const isBecomingRed = colour === 'yellow' && standing.yellow > 0;
	const twoYearsAhead = new Date();

	twoYearsAhead.setFullYear(twoYearsAhead.getFullYear() + 2);

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			onClose();
		}
	};

	const handleConfirm = async () => {
		setIsSaving(true);

		const { data, error } = await getSupabase().rpc('give_warn', {
			target_member: member.id,
			warn_colour: colour,
			reason: reason.trim(),
			target_ticket: isLinkChosen ? undefined : chosenTicket?.id,
			discord_link: isLinkChosen ? link.trim() : undefined,
		});

		setIsSaving(false);

		if (error) {
			notify({
				title: 'De warn is niet gegeven. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		notify({ title: `Warn gegeven. Amelia stuurt ${member.name} een DM.` });
		onGiven(data[0]?.suggests_ban ?? false, isLinkChosen ? undefined : chosenTicket);
	};

	return (
		<Modal
			open
			onOpenChange={handleOpenChange}
			title={`Warn geven aan ${member.name}`}
			text={`De warn telt meteen. ${member.name} krijgt een push en ziet de warn onder Jij.`}
			confirmLabel={colour === 'yellow' ? 'Gele warn geven' : 'Rode warn geven'}
			isConfirmDisabled={!isComplete || isSaving}
			onConfirm={handleConfirm}
			content={(
				<div className="leden-dialog">
					{fixedTicket && (
						<div className="leden-dialog-ticket">
							<span
								className="leden-ticket-icon"
								aria-hidden="true"
							>
								<Icon name="file" />
							</span>
							<span className="leden-person-text">
								<span className="leden-person-name">{`Bij ${fixedTicket.number}`}</span>
								<span className="leden-person-sub">{`${fixedTicket.subject} · ${formatWhen(fixedTicket.closedAt, false).toLowerCase()}`}</span>
							</span>
						</div>
					)}

					<RadioGroup
						variant="card"
						columns={2}
						ariaLabel="Kleur van de warn"
						value={colour}
						onValueChange={(value) => setColour(value === 'red' ? 'red' : 'yellow')}
						options={[
							{
								value: 'yellow',
								label: 'Geel',
								description: 'Telt 1 jaar',
								icon: 'flag',
							},
							{
								value: 'red',
								label: 'Rood',
								description: 'Telt 2 jaar',
								icon: 'flag',
							},
						]}
					/>

					<Field label="Reden">
						<TextInput
							size="small"
							maxLength={200}
							placeholder="Bijvoorbeeld: Spoilers zonder spoilertag"
							value={reason}
							onChange={(change) => setReason(change.target.value)}
						/>
					</Field>

					{!fixedTicket && (
						<Field label="Waar gaat het over">
							<RadioGroup
								variant="card"
								ariaLabel="Waar gaat het over"
								value={topic}
								onValueChange={setTopic}
								options={[
									...tickets.slice(0, TICKET_CHOICES).map((ticket) => ({
										value: String(ticket.id),
										label: ticket.number,
										description: `${ticket.subject} · ${formatWhen(ticket.closedAt, false)} · ${member.name} zat erin`,
									})),
									{
										value: 'link',
										label: 'Een bericht in Discord',
										description: 'Plak de link van het bericht',
									},
								]}
							/>
						</Field>
					)}

					{isLinkChosen && (
						<Field
							label="Link van het bericht"
							description="In Discord: rechtsklik op het bericht › Link kopiëren."
						>
							<TextInput
								type="url"
								size="small"
								icon="discord"
								placeholder="https://discord.com/channels/…"
								value={link}
								onChange={(change) => setLink(change.target.value)}
							/>
						</Field>
					)}

					{isBecomingRed && (
						<Alert
							variant="warning"
							value={`${member.name} heeft al een gele warn. Samen worden ze één rode, die telt tot ${MONTH_FORMAT.format(twoYearsAhead)}.`}
						/>
					)}

					{(colour === 'red' || isBecomingRed) && standing.red > 0 && (
						<Alert
							variant="warning"
							value={`${member.name} heeft al een rode warn. Een tweede rode is een ban: daarna opent het venster om te bannen.`}
						/>
					)}

					<Hint
						icon="discord"
						text="Amelia stuurt een DM met de reden."
					/>
				</div>
			)}
		/>
	);
};

export default WarnDialog;
