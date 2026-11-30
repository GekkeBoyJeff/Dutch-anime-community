'use client';

// 'use client' makes this dialog also run in the browser: it searches the members there while you type.

import { useEffect, useState } from 'react';

import { RANK_LABELS } from '@/lib/dashboardModules';
import type { Rank } from '@/lib/dashboardModules';
import { EUROS, LONG_DAY } from '@/lib/loadMoney';
import type { IncomeRow } from '@/lib/loadMoney';
import { getSupabase } from '@/lib/supabase';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import RadioGroup from '@/materials/forms/RadioGroup/RadioGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

// "Geld › Inkomsten › Ko-fi-naam koppelen": says which member a Ko-fi name belongs to. Every donation under that name,
// earlier and later, then counts for that member's supporter tier, which gives the rim of their member card.

type KofiLinkDialogProps = {
	// The Ko-fi donation whose name is linked.
	income: IncomeRow;
	// The member the name is linked to now. Defaults to none: the name is not linked yet.
	linkedMemberId?: number;
	// Called when the dialog is closed without linking.
	onClose: () => void;
	// Called after linking, to load the list again.
	onLinked: () => void;
};

// A member found by the search.
type FoundMember = {
	id: number;
	name: string;
	handle: string;
	rank: Rank;
};

// The search goes through search_money_members(), because only "Leden" may read the members table.
const KofiLinkDialog = ({
	income,
	linkedMemberId,
	onClose,
	onLinked,
}: KofiLinkDialogProps) => {
	const [query, setQuery] = useState('');
	const [found, setFound] = useState<FoundMember[]>([]);
	const [chosenId, setChosenId] = useState<string>();
	const chosen = found.find((person) => String(person.id) === chosenId);
	const firstName = chosen?.name.split(' ')[0];

	useEffect(() => {
		const search = query.trim();

		if (search.length < 2) {
			return;
		}

		// Waits a moment after the last key, so typing a name is one search, not one per letter.
		const timer = setTimeout(() => {
			getSupabase()
				.rpc('search_money_members', { search })
				.then(({ data, error }) => {
					if (error) {
						return;
					}

					setFound(data.map((person) => ({
						id: person.member_id,
						name: person.name,
						handle: person.handle,
						rank: person.rank,
					})));
				});
		}, 250);

		return () => clearTimeout(timer);
	}, [query]);

	const handleLink = async () => {
		if (!chosen) {
			return;
		}

		// A name that was linked before moves to the new member; a new name gets its own row.
		const { error } = linkedMemberId === undefined
			? await getSupabase().from('kofi_names').insert({
				name: income.source,
				member_id: chosen.id,
			})
			: await getSupabase().from('kofi_names').update({ member_id: chosen.id }).eq('name', income.source);

		if (error) {
			notify({
				type: 'error',
				title: 'Niet gekoppeld. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: `${income.source} hoort nu bij ${chosen.name}.` });
		onLinked();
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
			text={`${income.source} · ${EUROS.format(income.amount_cents / 100)} · ${LONG_DAY.format(new Date(income.received_on))} · Ko-fi`}
			confirmLabel="Koppelen"
			isConfirmDisabled={!chosen}
			onConfirm={handleLink}
			className="money-form"
			content={(
				<>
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
					{query.trim().length >= 2 && found.length > 0 && (
						<RadioGroup
							variant="card"
							ariaLabel="Welk lid"
							options={found.map((person) => ({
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
				</>
			)}
		/>
	);
};

export default KofiLinkDialog;
