'use client';

// 'use client' makes this dialog also run in the browser: it searches the members there while you type.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { RANK_LABELS } from '@/lib/dashboardModules';
import { formatDate } from '@/lib/formatDates';
import { formatEuros } from '@/lib/formatEuros';
import { getFirstName } from '@/lib/loadMoney';
import type { IncomeRow } from '@/lib/loadMoney';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { moneyMemberSearchQuery } from '../_data/searchMoneyMembers';
import type { FoundMoneyMember } from '../_data/searchMoneyMembers';

// "Geld › Inkomsten › Ko-fi-naam koppelen": says which member a Ko-fi name belongs to. Every donation under that name,
// earlier and later, then counts for that member's supporter tier, which gives the rim of their member card. This
// dialog only asks; the page links the name (useLinkKofiName).

type KofiLinkDialogProps = {
	// The Ko-fi donation whose name is linked.
	income: IncomeRow;
	// Whether the name is being linked: the button in the dialog is off then.
	isPending: boolean;
	// Called when the dialog is closed without linking.
	onClose: () => void;
	// Called with the chosen member once it is confirmed; the page links the name.
	onConfirm: (member: FoundMoneyMember) => void;
};

const KofiLinkDialog = ({
	income,
	isPending,
	onClose,
	onConfirm,
}: KofiLinkDialogProps) => {
	const [query, setQuery] = useState('');
	// Waits a moment after the last key, so typing a name is one search, not one per letter.
	const search = useDebouncedValue(query, 250);
	const found = useQuery(moneyMemberSearchQuery(search));
	const results = found.data ?? [];
	const [chosenId, setChosenId] = useState<string>();
	const chosen = results.find((person) => String(person.id) === chosenId);
	const firstName = chosen ? getFirstName(chosen.name) : undefined;

	const handleConfirm = () => {
		if (!chosen) {
			return;
		}

		onConfirm(chosen);
	};

	return (
		<Modal
			open
			onOpenChange={(isOpen) => {
				if (!isOpen) {
					onClose();
				}
			}}
			title="Ko-fi-naam koppelen"
			text={`${income.source} · ${formatEuros(income.amount_cents)} · ${formatDate(income.received_on, 'day')} · Ko-fi`}
			confirmLabel="Koppelen"
			isConfirmDisabled={!chosen || isPending}
			onConfirm={handleConfirm}
		>
			<Field label="Welk lid">
				<TextInput
					type="search"
					size="small"
					icon="search"
					placeholder="Zoek op naam of Discord-naam"
					value={query}
					onChange={(change) => setQuery(change.target.value)}
				/>
			</Field>
			{found.isError && (
				<InlineError
					text="De leden zijn niet geladen."
					onRetry={() => found.refetch()}
				/>
			)}
			{results.length > 0 && (
				<RadioGroup
					variant="card"
					ariaLabel="Welk lid"
					items={results.map((person) => ({
						value: String(person.id),
						label: person.name,
						description: `@${person.handle} · ${RANK_LABELS[person.rank]}`,
					}))}
					value={chosenId ?? ''}
					onValueChange={setChosenId}
				/>
			)}
			{chosen && (
				<Hint
					icon="id-card"
					text={`${firstName} krijgt de supportersrand op de kaart, en staat op de bedankpagina als ${firstName} dat aanzet. Alle donaties onder deze naam tellen mee.`}
				/>
			)}
		</Modal>
	);
};

export default KofiLinkDialog;
