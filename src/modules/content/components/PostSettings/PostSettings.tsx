import { useState } from 'react';

import Pill from '@/materials/basics/Pill/Pill';
import Card from '@/materials/components/Card/Card';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import type { SelectOption } from '@/materials/forms/Select/Select';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { buildEventItems } from '@/modules/events/lib/buildEventItems';
import type { Tables, TablesUpdate } from '@/types/database.types';

import PostStatusCard from './PostStatusCard';

// A paid partnership while it is being filled in: the amount in cents (0 while empty) and the last day (yyyy-mm-dd).
export type PartnershipDraft = {
	amountCents: number;
	liveUntil: string;
};

// An event to pick: its name, and its name with its days ("Dutch Comic Con winter · 21 – 22 november").
export type EventOption = {
	id: number;
	name: string;
	// Its days: "21 – 22 november".
	days: string;
	label: string;
};

export type PostSettingsProps = {
	// The post as it is in the editor.
	post: Tables<'posts'>;
	// The paid partnership, or null when it is off.
	partnership: PartnershipDraft | null;
	// The events a post can be about, newest first.
	events: EventOption[];
	// Whether the viewer may change the post; without it every field is read-only.
	canEdit: boolean;
	// Called with the changed fields of the post.
	onChange: (change: TablesUpdate<'posts'>) => void;
	// Called with the partnership as it is now, or null when it is switched off.
	onPartnershipChange: (partnership: PartnershipDraft | null) => void;
	// Called when another event is chosen, or none. A thank-you post then takes its figures, photos and staff.
	onChooseEvent: (eventId: number | null) => void;
};

// The amount in the field as a Dutch number: "150" or "150,5".
const EUROS = new Intl.NumberFormat('nl-NL', {
	minimumFractionDigits: 0,
	maximumFractionDigits: 2,
});

// An amount typed as "150" or "150,50", in cents; 0 when it is not an amount.
const parseCents = (typed: string): number => {
	const amount = Number(typed.replace(/\./g, '').replace(',', '.'));

	return Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) : 0;
};

type PostFromCardProps = {
	// The news post as it is in the editor.
	post: Tables<'posts'>;
	// The choices of the event field.
	eventItems: SelectOption[];
	// The partner's site as typed, which is only saved once it is a web address.
	link: string;
	// The paid partnership, or null when it is off: it decides what the hint under the partner says.
	partnership: PartnershipDraft | null;
	// Whether the viewer may change the post.
	canEdit: boolean;
	// Called with the link as it is typed.
	onLinkChange: (link: string) => void;
	// Called with the changed fields of the post.
	onChange: (change: TablesUpdate<'posts'>) => void;
	// Called with null when "Van DAC" switches the paid partnership off.
	onPartnershipChange: (partnership: PartnershipDraft | null) => void;
	// Called when another event is chosen, or none.
	onChooseEvent: (eventId: number | null) => void;
};

// "Van wie" of a news post: "Van DAC", with an optional event, or "Met een partner" with their name and their site.
const PostFromCard = ({
	post,
	eventItems,
	link,
	partnership,
	canEdit,
	onLinkChange,
	onChange,
	onPartnershipChange,
	onChooseEvent,
}: PostFromCardProps) => {
	const isLinkWrong = link.trim() !== '' && !link.trim().startsWith('https://');

	return (
		<Card
			variant="filled"
			title="Van wie"
		>
			<div
				className="post-settings-pills"
				role="group"
				aria-label="Van wie"
			>
				<Pill
					value="Van DAC"
					isActive={!post.is_with_partner}
					disabled={!canEdit}
					onClick={() => {
						onChange({ is_with_partner: false });
						onPartnershipChange(null);
					}}
				/>
				<Pill
					value="Met een partner"
					isActive={post.is_with_partner}
					disabled={!canEdit}
					onClick={() => onChange({ is_with_partner: true })}
				/>
			</div>

			{!post.is_with_partner && (
				<Field
					label="Over een evenement · niet verplicht"
					description="Het evenement staat onder de foto, met een link naar de agenda."
				>
					<Select
						items={eventItems}
						value={post.event_id === null ? '' : String(post.event_id)}
						disabled={!canEdit}
						onValueChange={(value) => onChooseEvent(value ? Number(value) : null)}
					/>
				</Field>
			)}

			{post.is_with_partner && (
				<>
					<Field label="Naam">
						<TextInput
							maxLength={100}
							value={post.partner_name ?? ''}
							disabled={!canEdit}
							onChange={(change) => onChange({ partner_name: change.target.value || null })}
						/>
					</Field>
					<Field
						label="Hun site"
						error={isLinkWrong ? 'Een link begint met https://' : undefined}
						isInvalid={isLinkWrong}
					>
						<TextInput
							type="url"
							placeholder="https://"
							maxLength={300}
							value={link}
							disabled={!canEdit}
							onChange={(change) => {
								const typed = change.target.value.trim();

								onLinkChange(change.target.value);

								// The partner's name links off the site, so only an https address is saved (the database
								// refuses anything else); while it is not one yet, the field says so and keeps the old link.
								if (!typed || typed.startsWith('https://')) {
									onChange({ partner_url: typed || null });
								}
							}}
						/>
					</Field>
					<p className="body is-small post-settings-hint">
						{partnership
							? 'De naam linkt naar hun site.'
							: `Onder de foto staat “Samen met ${post.partner_name || '…'}”, met hun site eronder; de naam linkt ernaar.`}
					</p>
				</>
			)}
		</Card>
	);
};

type PaidPartnershipCardProps = {
	// The paid partnership, or null when it is off.
	partnership: PartnershipDraft | null;
	// The partner's name as the site shows it, "…" while it is empty.
	partnerName: string;
	// The amount as typed.
	amount: string;
	// Whether the viewer may change the post.
	canEdit: boolean;
	// Called with the amount as it is typed.
	onAmountChange: (amount: string) => void;
	// Called with the partnership as it is now, or null when it is switched off.
	onPartnershipChange: (partnership: PartnershipDraft | null) => void;
};

// "Betaalde samenwerking" of a news post with a partner: the switch, then the amount and the last day it is live.
const PaidPartnershipCard = ({
	partnership,
	partnerName,
	amount,
	canEdit,
	onAmountChange,
	onPartnershipChange,
}: PaidPartnershipCardProps) => {
	return (
		<Card variant="filled">
			<Switch
				label="Betaalde samenwerking"
				description="Ze betalen DAC om dit te plaatsen"
				checked={partnership !== null}
				disabled={!canEdit}
				onCheckedChange={(checked) => onPartnershipChange(checked
					? {
						amountCents: 0,
						liveUntil: '',
					}
					: null)}
			/>
			{partnership && (
				<>
					<Field label="Bedrag">
						<TextInput
							prefix="€"
							inputMode="decimal"
							value={amount}
							disabled={!canEdit}
							onChange={(change) => {
								onAmountChange(change.target.value);
								onPartnershipChange({
									...partnership,
									amountCents: parseCents(change.target.value),
								});
							}}
						/>
					</Field>
					<Field label="Live tot en met">
						<TextInput
							type="date"
							value={partnership.liveUntil}
							disabled={!canEdit}
							onChange={(change) => onPartnershipChange({
								...partnership,
								liveUntil: change.target.value,
							})}
						/>
					</Field>
					<p className="body is-small post-settings-hint">{`Op de site staat dan één keer, onder de foto naast Nieuws: “In samenwerking met ${partnerName}”. Het bedrag komt bij Geld › Inkomsten, als Sponsor. Na de laatste dag gaat hij vanzelf offline.`}</p>
				</>
			)}
			{!partnership && (
				<p className="body is-small post-settings-hint">Zet hem aan als ze ervoor betalen. Dan staat onder de foto het gele label “In samenwerking met …”.</p>
			)}
		</Card>
	);
};

type ThankYouCardsProps = {
	// The thank-you post as it is in the editor.
	post: Tables<'posts'>;
	// The choices of the event field.
	eventItems: SelectOption[];
	// Whether the viewer may change the post.
	canEdit: boolean;
	// Called with the changed fields of the post.
	onChange: (change: TablesUpdate<'posts'>) => void;
	// Called when another event is chosen, or none.
	onChooseEvent: (eventId: number | null) => void;
};

// For a "Bedankpost": its event, and which of the event's parts go on the post.
const ThankYouCards = ({
	post,
	eventItems,
	canEdit,
	onChange,
	onChooseEvent,
}: ThankYouCardsProps) => {
	return (
		<>
			<Card
				variant="filled"
				title="Evenement"
			>
				<Field
					label="Welk evenement"
					description="De cijfers, de foto’s uit Media en de staff komen eruit. Het evenement staat onder de foto."
				>
					<Select
						items={eventItems}
						value={post.event_id === null ? '' : String(post.event_id)}
						disabled={!canEdit}
						onValueChange={(value) => onChooseEvent(value ? Number(value) : null)}
					/>
				</Field>
			</Card>
			<Card
				variant="filled"
				title="Op de post"
				className="post-settings-switches"
			>
				<Switch
					label="De cijfers"
					description="Kaarten gescand, voor het eerst bij de stand, de staff"
					checked={post.show_figures}
					disabled={!canEdit}
					onCheckedChange={(checked) => onChange({ show_figures: checked })}
				/>
				<Switch
					label="Foto’s"
					description="Drie uit Media"
					checked={post.show_photos}
					disabled={!canEdit}
					onCheckedChange={(checked) => onChange({ show_photos: checked })}
				/>
				<Switch
					label="Met dank aan"
					description="Wie van de staff erbij wil"
					checked={post.show_thanks}
					disabled={!canEdit}
					onCheckedChange={(checked) => onChange({ show_thanks: checked })}
				/>
			</Card>
		</>
	);
};

// "Waar hij staat": the two places a published post appears, each opening in a new tab.
const PostPlacesCard = () => {
	return (
		<Card
			variant="filled"
			title="Waar hij staat"
		>
			<div className="post-settings-pills">
				<Pill
					value="Nieuws"
					url="/nieuws/"
					target="_blank"
					isActive
				/>
				<Pill
					value="Home · blok Nieuws"
					url="/"
					target="_blank"
					isActive
				/>
			</div>
		</Card>
	);
};

/**
 * PostSettings is the settings of a post, beside it in the editor and in a sheet on a phone: where it stands, from whom
 * it is, its event or partner, a paid partnership, and where the post appears on the site.
 *
 * For "Nieuws": from whom, and with a partner "Betaalde samenwerking" with the amount and the last day. For a
 * "Bedankpost": the event, and which of its parts go on the post. What is typed in the amount and the link stays here,
 * because the field shows it as typed while the post keeps only what can be saved.
 */
const PostSettings = ({
	post,
	partnership,
	events,
	canEdit,
	onChange,
	onPartnershipChange,
	onChooseEvent,
}: PostSettingsProps) => {
	const [amount, setAmount] = useState(partnership && partnership.amountCents > 0 ? EUROS.format(partnership.amountCents / 100) : '');
	const [link, setLink] = useState(post.partner_url ?? '');
	const eventItems = buildEventItems(events);

	return (
		<div className="post-settings">
			<PostStatusCard post={post} />

			{post.kind === 'news' && (
				<PostFromCard
					post={post}
					eventItems={eventItems}
					link={link}
					partnership={partnership}
					canEdit={canEdit}
					onLinkChange={setLink}
					onChange={onChange}
					onPartnershipChange={onPartnershipChange}
					onChooseEvent={onChooseEvent}
				/>
			)}

			{post.kind === 'news' && post.is_with_partner && (
				<PaidPartnershipCard
					partnership={partnership}
					partnerName={post.partner_name || '…'}
					amount={amount}
					canEdit={canEdit}
					onAmountChange={setAmount}
					onPartnershipChange={onPartnershipChange}
				/>
			)}

			{post.kind === 'thank_you' && (
				<ThankYouCards
					post={post}
					eventItems={eventItems}
					canEdit={canEdit}
					onChange={onChange}
					onChooseEvent={onChooseEvent}
				/>
			)}

			<PostPlacesCard />
		</div>
	);
};

export default PostSettings;
