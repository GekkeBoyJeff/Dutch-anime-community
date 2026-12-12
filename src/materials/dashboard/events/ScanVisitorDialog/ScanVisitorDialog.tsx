// ScanVisitorDialog is "Zoek een bezoeker" in "Kaart scannen": a visitor whose card will not scan is found by the
// username under its QR code. A visitor already counted at this con shows when, and cannot be picked again. It only
// picks the visitor; the scanner counts them, as a scan of the card would.

import { useState } from 'react';

import type { ConScan } from '@/data/events/scan';
import { visitorSearchQuery } from '@/data/members/memberSearches';
import { useMemberSearch } from '@/hooks/members/useMemberSearch';
import { formatDate } from '@/lib/formatDates';
import Modal from '@/materials/components/Modal/Modal';
import MemberSearch from '@/materials/dashboard/MemberSearch/MemberSearch';

export type ScanVisitorDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// The con the visitor is counted at.
	eventId: number;
	// The con's scans: a visitor among them shows "Geteld om 11:42".
	scans: ConScan[];
	// Called with the member to count.
	onConfirm: (memberId: number) => void;
	// Closes the dialog without counting.
	onClose: () => void;
};

const ScanVisitorDialog = ({
	open,
	eventId,
	scans,
	onConfirm,
	onClose,
}: ScanVisitorDialogProps) => {
	const search = useMemberSearch((query: string) => visitorSearchQuery(eventId, query), (visitor) => {
		const counted = scans.find((scan) => scan.member_id === visitor.memberId);

		return {
			value: String(visitor.memberId),
			label: visitor.name,
			description: counted ? `Geteld ${formatDate(counted.scanned_at, 'weekday')} om ${formatDate(counted.scanned_at, 'time')}` : undefined,
			disabled: counted !== undefined,
		};
	});
	const [wasOpen, setWasOpen] = useState(open);

	// Once the dialog closes, the search starts empty for the next visitor. Setting state during the render, when `open`
	// changed, is React's way to follow a new value without an extra effect.
	if (open !== wasOpen) {
		setWasOpen(open);

		if (!open) {
			search.changeQuery('');
		}
	}

	const handleConfirm = () => {
		if (search.chosen) {
			onConfirm(search.chosen.memberId);
		}
	};

	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Zoek een bezoeker"
			text="De gebruikersnaam staat onder de QR-code op de kaart."
			confirmLabel="Tellen"
			isConfirmDisabled={!search.chosen}
			onConfirm={handleConfirm}
		>
			<MemberSearch
				label="Gebruikersnaam"
				placeholder="Zoek op gebruikersnaam"
				query={search.query}
				items={search.items}
				value={search.chosenId}
				status={search.status}
				onQueryChange={search.changeQuery}
				onValueChange={search.choose}
				onRetry={search.retry}
			/>
		</Modal>
	);
};

export default ScanVisitorDialog;
