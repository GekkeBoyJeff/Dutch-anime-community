import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { getFirstName } from '@/lib/getFirstName';
import { RANK_LABELS } from '@/lib/ranksAndRoles';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import SearchChoice from '@/materials/dashboard/SearchChoice/SearchChoice';
import { moneyMemberSearchQuery } from '@/modules/members/data/memberSearches';
import { useMemberSearch } from '@/modules/members/hooks/useMemberSearch';
import type { IncomeRow } from '@/modules/money/data/incomes';
import { useLinkKofiName } from '@/modules/money/data/incomes';

export type KofiLinkDialogProps = {
	// The Ko-fi donation whose name is linked.
	income: IncomeRow;
	// Whether its Ko-fi name is linked to a member already: the link then moves to the member found.
	hasLink: boolean;
	// Closes the dialog: without linking, or once the name is linked.
	onClose: () => void;
};

/**
 * KofiLinkDialog is "Geld › Inkomsten › Ko-fi-naam koppelen": says which member a Ko-fi name belongs to. Every donation
 * under that name, earlier and later, then counts for that member's supporter tier, which gives the rim of their member
 * card. The dialog links the name itself (useLinkKofiName) and closes once that is done.
 */
const KofiLinkDialog = ({
	income,
	hasLink,
	onClose,
}: KofiLinkDialogProps) => {
	const linkKofiName = useLinkKofiName();
	// While its own save runs the dialog stays open: closed and opened again it would hold the values from before that
	// save, and saving those would undo it.
	const handleClose = () => {
		if (!linkKofiName.isPending) {
			onClose();
		}
	};
	const search = useMemberSearch(moneyMemberSearchQuery, (person) => ({
		value: String(person.id),
		label: person.name,
		description: `@${person.handle} · ${RANK_LABELS[person.rank]}`,
	}));
	const firstName = search.chosen ? getFirstName(search.chosen.name) : undefined;

	const handleConfirm = () => {
		if (!search.chosen) {
			return;
		}

		linkKofiName.mutate({
			name: income.source,
			member: search.chosen,
			hasLink,
		}, { onSuccess: onClose });
	};

	return (
		<Modal
			open
			onClose={handleClose}
			title="Ko-fi-naam koppelen"
			text={`${income.source} · ${formatEuros(income.amount_cents)} · ${formatDate(income.received_on, 'day')} · Ko-fi`}
			confirmLabel="Koppelen"
			isConfirmDisabled={!search.chosen}
			isConfirmPending={linkKofiName.isPending}
			onConfirm={handleConfirm}
		>
			<SearchChoice
				label="Welk lid"
				placeholder="Zoek op naam of Discord-naam"
				{...search.field}
			/>
			{search.chosen && (
				<Hint
					icon="id-card"
					text={`${firstName} krijgt de supportersrand op de kaart, en staat op de bedankpagina als ${firstName} dat aanzet. Alle donaties onder deze naam tellen mee.`}
				/>
			)}
		</Modal>
	);
};

export default KofiLinkDialog;
