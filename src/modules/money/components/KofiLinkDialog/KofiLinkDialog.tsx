import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { getFirstName } from '@/lib/getFirstName';
import { RANK_LABELS } from '@/lib/ranksAndRoles';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import SearchChoice from '@/materials/dashboard/SearchChoice/SearchChoice';
import type { FoundMoneyMember } from '@/modules/members/data/memberSearches';
import { moneyMemberSearchQuery } from '@/modules/members/data/memberSearches';
import { useMemberSearch } from '@/modules/members/hooks/useMemberSearch';
import type { IncomeRow } from '@/modules/money/data/incomes';

export type KofiLinkDialogProps = {
	// The Ko-fi donation whose name is linked.
	income: IncomeRow;
	// Shows a spinner on the confirm button while the name is linked.
	isPending: boolean;
	// Closes the dialog without linking.
	onClose: () => void;
	// Links the Ko-fi name to the member found.
	onConfirm: (member: FoundMoneyMember) => void;
};

/**
 * KofiLinkDialog is "Geld › Inkomsten › Ko-fi-naam koppelen": says which member a Ko-fi name belongs to. Every donation
 * under that name, earlier and later, then counts for that member's supporter tier, which gives the rim of their member
 * card. This dialog only asks; the page links the name (useLinkKofiName).
 */
const KofiLinkDialog = ({
	income,
	isPending,
	onClose,
	onConfirm,
}: KofiLinkDialogProps) => {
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

		onConfirm(search.chosen);
	};

	return (
		<Modal
			open
			onClose={onClose}
			title="Ko-fi-naam koppelen"
			text={`${income.source} · ${formatEuros(income.amount_cents)} · ${formatDate(income.received_on, 'day')} · Ko-fi`}
			confirmLabel="Koppelen"
			isConfirmDisabled={!search.chosen}
			isConfirmPending={isPending}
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
