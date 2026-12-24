import { useState } from 'react';

import { formatDate } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import { useReportLate } from '@/modules/events/data/conDay';
import type { LoadedConEdition } from '@/modules/events/data/conEdition';
import { useRequestWithdrawal } from '@/modules/events/data/roster';
import { findLateArrival } from '@/modules/events/lib/calculateRoster';
import type { OwnShift } from '@/modules/events/lib/calculateRoster';
import { findContactName } from '@/modules/events/lib/findContactName';
import ShiftLateDialog from '@/modules/start/components/ShiftLateDialog/ShiftLateDialog';

export type ShiftStatusProps = {
	// The con, for what the viewer said about their shift and who hears it.
	edition: LoadedConEdition;
	// The viewer's shift, which starts later today.
	shift: OwnShift;
};

/**
 * ShiftStatus says whether the viewer is on time for a shift that starts later today: the button "Ik ben later", or
 * once that is said from when they are there with "Aanpassen", or that they asked out of it. It stands in the ShiftCard
 * on Start on a con day, and saves what its dialog asks.
 */
const ShiftStatus = ({
	edition,
	shift,
}: ShiftStatusProps) => {
	const reportLate = useReportLate();
	const requestWithdrawal = useRequestWithdrawal();
	const [isLateOpen, setIsLateOpen] = useState(false);
	const ownId = edition.ownStaffId ?? -1;
	// Who made the con arranges it, so they have nobody to tell: the roster says it.
	const isMaker = edition.loaded.event.created_by === edition.loaded.ownMemberId;
	const contactName = isMaker ? undefined : findContactName(edition);
	const late = findLateArrival(edition, ownId, shift.startsAt);
	const ownRequests = edition.withdrawals.filter((item) => item.staff_id === ownId);
	const hasAskedOut = (from: Date, to: Date): boolean => ownRequests.some((item) => new Date(item.starts_at) < to && new Date(item.ends_at) > from);
	// This shift, and a later one on the same day that they have not asked out of already: the database refuses a block
	// that is in an open request.
	const blocksToAskOut = shift.day.blocks.filter((block) => (
		block.startsAt >= shift.startsAt && block.staffIds.includes(ownId) && !hasAskedOut(block.startsAt, block.endsAt)
	));
	const handleSent = () => setIsLateOpen(false);

	if (hasAskedOut(shift.startsAt, shift.endsAt)) {
		return (
			<p className="body is-small shift-status">
				{contactName
					? `Je vroeg eruit. Je krijgt een melding zodra ${contactName} beslist; tot dan sta je erop.`
					: 'Je vroeg eruit. Het staat bij “Te regelen vandaag”; tot je het regelt, sta je erop.'}
			</p>
		);
	}

	return (
		<div className="shift-status">
			{!late && (
				<Button
					variant="outline"
					value="Ik ben later"
					isWide
					onClick={() => setIsLateOpen(true)}
				/>
			)}
			{late && (
				<div className="shift-status-late">
					<div>
						<p className="body shift-status-arrival">{`Rond ${formatDate(late.arrivesAt, 'time')}`}</p>
						<p className="body is-small shift-status-note">{[`Gemeld om ${formatDate(late.saidAt, 'time')}`, contactName && `aan ${contactName}`].filter(Boolean).join(' ')}</p>
					</div>
					<Button
						variant="outline"
						value="Aanpassen"
						onClick={() => setIsLateOpen(true)}
					/>
				</div>
			)}
			{isLateOpen && (
				<ShiftLateDialog
					shift={shift}
					isLate={late !== undefined}
					contactName={contactName}
					isPending={reportLate.isPending || requestWithdrawal.isPending}
					onReport={(arrivesAt, note) => reportLate.mutate({
						eventId: edition.loaded.event.id,
						shiftStartsAt: shift.startsAt,
						arrivesAt,
						note: note.trim() || undefined,
						contactName,
					}, { onSuccess: handleSent })}
					onAskOut={(reason) => requestWithdrawal.mutate({
						blockIds: blocksToAskOut.map((block) => block.id),
						reason: reason.trim() || undefined,
						contactName,
					}, { onSuccess: handleSent })}
					onClose={() => setIsLateOpen(false)}
				/>
			)}
		</div>
	);
};

export default ShiftStatus;
