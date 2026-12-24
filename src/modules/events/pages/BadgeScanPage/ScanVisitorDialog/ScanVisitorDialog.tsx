import { useState } from 'react';

import { formatDate } from '@/lib/formatDates';
import InlineError from '@/materials/components/InlineError/InlineError';
import ListItem from '@/materials/components/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { EventScan } from '@/modules/events/data/scan';
import { visitorSearchQuery } from '@/modules/members/data/memberSearches';
import { useMemberSearch } from '@/modules/members/hooks/useMemberSearch';

export type ScanVisitorDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// The con or meetup the visitor is counted at.
	eventId: number;
	// The event's scans: a visitor among them shows "Geteld 11:42" instead of "Tellen".
	scans: EventScan[];
	// Called with the member to count.
	onConfirm: (memberId: number) => void;
	// Closes the dialog without counting.
	onClose: () => void;
};

/**
 * ScanVisitorDialog is "Zoek een bezoeker" in "Kaart scannen": a visitor whose card will not scan is found by the
 * username under its QR code, each with their face, and counted with the "Tellen" on their row. A visitor already
 * counted at this event shows when instead. It only says whom to count; the scanner counts them, as a scan of the card
 * would.
 */
const ScanVisitorDialog = ({
	open,
	eventId,
	scans,
	onConfirm,
	onClose,
}: ScanVisitorDialogProps) => {
	const search = useMemberSearch((query: string) => visitorSearchQuery(eventId, query), (visitor) => ({
		value: String(visitor.memberId),
		label: visitor.name,
	}));
	const [wasOpen, setWasOpen] = useState(open);

	// Once the dialog closes, the search starts empty for the next visitor. Setting state during the render, when `open`
	// changed, is React's way to follow a new value without an extra effect.
	if (open !== wasOpen) {
		setWasOpen(open);

		if (!open) {
			search.field.onQueryChange('');
		}
	}

	const visitors = search.rows.map((visitor) => {
		const counted = scans.find((scan) => scan.member_id === visitor.memberId);

		return {
			key: String(visitor.memberId),
			avatar: { src: visitor.photoUrl },
			title: visitor.name,
			sub: `@${visitor.handle}`,
			tag: counted
				? {
					value: `Geteld ${formatDate(counted.scanned_at, 'time')}`,
					tone: 'good' as const,
					isPill: true,
				}
				: undefined,
			actions: counted
				? undefined
				: [{
					value: 'Tellen',
					onClick: () => onConfirm(visitor.memberId),
				}],
		};
	});

	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Zoek een bezoeker"
		>
			<Field description="De gebruikersnaam staat onder de QR-code op de kaart.">
				<TextInput
					type="search"
					icon="search"
					placeholder="Zoek op gebruikersnaam"
					aria-label="Gebruikersnaam"
					value={search.field.query}
					onChange={(change) => search.field.onQueryChange(change.target.value)}
				/>
			</Field>
			{search.field.status === 'failed' && (
				<InlineError
					text="De bezoekers zijn niet geladen."
					onRetry={search.field.onRetry}
				/>
			)}
			{visitors.length > 0 && (
				<ul>
					{visitors.map(({ key, ...item }) => (
						<ListItem
							key={key}
							{...item}
						/>
					))}
				</ul>
			)}
			{search.field.status === 'none' && <p className="body is-small">Niemand gevonden.</p>}
		</Modal>
	);
};

export default ScanVisitorDialog;
