'use client';

// 'use client' makes this component also run in the browser: it keeps the typed amount and link in state.

import { useState } from 'react';

import { getFileName } from '@/lib/getFileName';
import Button from '@/materials/basics/Button/Button';
import Pill from '@/materials/basics/Pill/Pill';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Database } from '@/types/database.types';

import MediaPicker from '../../MediaPicker';

// The settings of a post, beside it in the editor and in a sheet on a phone: from whom it is, its event or partner, a
// paid partnership, and where the post appears on the site.

export type PostRow = Database['public']['Tables']['posts']['Row'];

// The fields of a post that the editor changes.
export type PostChange = Database['public']['Tables']['posts']['Update'];

// A paid partnership while it is being filled in: the amount in cents (0 while empty) and the last day (yyyy-mm-dd).
export type PartnershipDraft = {
	amountCents: number;
	liveUntil: string;
};

// An event to pick, with its date ("Dutch Comic Con winter · 21 en 22 nov").
export type EventOption = {
	id: number;
	label: string;
};

type PostSettingsProps = {
	// The post as it is in the editor.
	post: PostRow;
	// The paid partnership, or null when it is off.
	partnership: PartnershipDraft | null;
	// The events a post can be about, newest first.
	events: EventOption[];
	// Whether the viewer may change the post; without it every field is read-only.
	canEdit: boolean;
	// Called with the changed fields of the post.
	onChange: (change: PostChange) => void;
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

// For "Nieuws": from whom ("Van DAC", with an optional event, or "Met een partner" with their name, one line, button
// and link) and, with a partner, "Betaalde samenwerking" with the amount and the last day. For a "Bedankpost": the
// event, and which of its parts go on the post.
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
	const [isPickingLogo, setIsPickingLogo] = useState(false);
	const [link, setLink] = useState(post.partner_url ?? '');
	const isLinkWrong = link.trim() !== '' && !link.trim().startsWith('https://');
	const eventOptions = [
		{
			value: '',
			label: 'Geen evenement',
		},
		...events.map((event) => ({
			value: String(event.id),
			label: event.label,
		})),
	];
	const partnerName = post.partner_name || '…';

	return (
		<div className="post-settings">
			{post.kind === 'news' && (
				<section className="content-card">
					<p className="body is-small post-settings-label">Van wie</p>
					<div
						className="content-pills"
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
							description="Het evenement staat naast de tekst, met een link naar de agenda."
						>
							<Select
								size="small"
								options={eventOptions}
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
									size="small"
									maxLength={100}
									value={post.partner_name ?? ''}
									disabled={!canEdit}
									onChange={(change) => onChange({ partner_name: change.target.value || null })}
								/>
							</Field>
							<Field
								label="Logo · niet verplicht"
								description="Zonder logo staat alleen de naam er."
							>
								<span className="post-settings-logo">
									<Button
										variant="outline"
										size="small"
										icon="upload"
										iconPosition="end"
										value={post.partner_logo_path ? getFileName(post.partner_logo_path) : 'Logo uploaden · svg of png'}
										disabled={!canEdit}
										onClick={() => setIsPickingLogo(true)}
									/>
									{post.partner_logo_path && canEdit && (
										<Button
											variant="secondary"
											size="small"
											value="Weghalen"
											onClick={() => onChange({ partner_logo_path: null })}
										/>
									)}
								</span>
							</Field>
							<MediaPicker
								open={isPickingLogo}
								onOpenChange={setIsPickingLogo}
								onPick={(media) => onChange({ partner_logo_path: media.path })}
							/>
							<Field label="Eén regel over hen">
								<TextInput
									size="small"
									maxLength={200}
									value={post.partner_line ?? ''}
									disabled={!canEdit}
									onChange={(change) => onChange({ partner_line: change.target.value || null })}
								/>
							</Field>
							<Field label="Knop">
								<TextInput
									size="small"
									maxLength={60}
									value={post.partner_button ?? ''}
									disabled={!canEdit}
									onChange={(change) => onChange({ partner_button: change.target.value || null })}
								/>
							</Field>
							<Field
								label="Link"
								error={isLinkWrong ? 'Een link begint met https://' : undefined}
								isInvalid={isLinkWrong}
							>
								<TextInput
									size="small"
									type="url"
									placeholder="https://"
									maxLength={300}
									value={link}
									disabled={!canEdit}
									onChange={(change) => {
										const typed = change.target.value.trim();

										setLink(change.target.value);

										// The partner's button leads off the site, so only an https address is saved (the database
										// refuses anything else); while it is not one yet, the field says so and keeps the old link.
										if (!typed || typed.startsWith('https://')) {
											onChange({ partner_url: typed || null });
										}
									}}
								/>
							</Field>
							<p className="body is-small post-settings-hint">Hun kaart met de knop staat naast de tekst, onder “Over de partner”.</p>
						</>
					)}
				</section>
			)}

			{post.kind === 'news' && post.is_with_partner && (
				<section className="content-card">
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
									size="small"
									prefix="€"
									inputMode="decimal"
									value={amount}
									disabled={!canEdit}
									onChange={(change) => {
										setAmount(change.target.value);
										onPartnershipChange({
											...partnership,
											amountCents: parseCents(change.target.value),
										});
									}}
								/>
							</Field>
							<Field label="Live tot en met">
								<TextInput
									size="small"
									type="date"
									value={partnership.liveUntil}
									disabled={!canEdit}
									onChange={(change) => onPartnershipChange({
										...partnership,
										liveUntil: change.target.value,
									})}
								/>
							</Field>
							<p className="body is-small post-settings-hint">{`Op de site staat dan één keer, boven de titel: “In samenwerking met ${partnerName}”. Het bedrag komt bij Geld › Inkomsten, als Sponsor. Na de laatste dag gaat hij vanzelf offline.`}</p>
						</>
					)}
					{!partnership && (
						<p className="body is-small post-settings-hint">Zet hem aan als ze ervoor betalen. Dan staat er boven de titel “In samenwerking met …”.</p>
					)}
				</section>
			)}

			{post.kind === 'thank_you' && (
				<>
					<section className="content-card">
						<p className="body is-small post-settings-label">Evenement</p>
						<Field
							label="Welk evenement"
							description="De cijfers, de foto’s uit Media en de staff komen eruit. Het evenement staat naast de tekst."
						>
							<Select
								size="small"
								options={eventOptions}
								value={post.event_id === null ? '' : String(post.event_id)}
								disabled={!canEdit}
								onValueChange={(value) => onChooseEvent(value ? Number(value) : null)}
							/>
						</Field>
					</section>
					<section className="content-card post-settings-switches">
						<p className="body is-small post-settings-label">Op de post</p>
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
					</section>
				</>
			)}

			<section className="content-card">
				<p className="body is-small post-settings-label">Waar hij staat</p>
				{/* The places on the site that show the post; each opens that page in a new tab. */}
				<div className="content-pills">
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
			</section>
		</div>
	);
};

export default PostSettings;
