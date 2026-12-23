// LinkConEditionsDialog is "Bestaande con koppelen" of a convention: the cons under Evenementen without a convention, found
// by name or place, of which several are ticked at once to become its editions. It only picks them; the tab that opens
// it links them.

import { useId, useState } from 'react';

import { matchesSearch } from '@/lib/matchesSearch';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';
import Hint from '@/materials/dashboard/Hint/Hint';
import CheckboxGroup from '@/materials/forms/CheckboxGroup/CheckboxGroup';
import TextInput from '@/materials/forms/TextInput/TextInput';

// A con under Evenementen that is no edition of a convention yet.
export type UnlinkedConEdition = {
	// The event of the con.
	eventId: number;
	// Its whole name: "Dutch Comic Con Winter 2022".
	name: string;
	// Its days with the year: "10 – 11 dec 2022".
	days: string;
	// Where it is: "Jaarbeurs Utrecht". Defaults to none.
	place?: string;
};

export type LinkConEditionsDialogProps = {
	// The convention they become editions of, in the line under the title.
	conventionName: string;
	// The cons to choose from, newest first.
	items: UnlinkedConEdition[];
	// Shows a spinner on the main button while they are linked.
	isPending: boolean;
	// Closes the dialog without linking.
	onClose: () => void;
	// Links the event ids of the ticked cons.
	onConfirm: (eventIds: number[]) => void;
};

const LinkConEditionsDialog = ({
	conventionName,
	items,
	isPending,
	onClose,
	onConfirm,
}: LinkConEditionsDialogProps) => {
	const headingId = useId();
	const [search, setSearch] = useState('');
	// The ticked cons stay ticked while the search hides them.
	const [chosen, setChosen] = useState<string[]>([]);
	const matching = items.filter((edition) => matchesSearch([edition.name, edition.place], search));
	const count = search.trim() ? `${matching.length} van ${items.length}` : String(items.length);

	return (
		<Modal
			open
			onClose={onClose}
			title="Bestaande con koppelen"
			text={`Ze worden edities van ${conventionName}. Hun staff, rooster en aanmeldingen blijven zoals ze zijn.`}
			confirmLabel={chosen.length > 0 ? `${chosen.length} koppelen` : 'Koppelen'}
			isConfirmDisabled={chosen.length === 0}
			isConfirmPending={isPending}
			onConfirm={() => onConfirm(chosen.map(Number))}
		>
			{items.length === 0 && <Hint text="Elke con onder Evenementen hoort al bij een conventie." />}
			{items.length > 0 && (
				<>
					<TextInput
						type="search"
						icon="search"
						placeholder="Zoek een con"
						aria-label="Zoek een con op naam of plek"
						value={search}
						onChange={(change) => setSearch(change.target.value)}
					/>
					<Title
						id={headingId}
						text={`Cons zonder conventie · ${count}`}
						size="caption-caps"
						element="h3"
					/>
					{matching.length === 0 && <Hint text="Geen con gevonden met die naam of plek." />}
					<CheckboxGroup
						variant="row"
						isDivided
						aria-labelledby={headingId}
						items={matching.map((edition) => ({
							value: String(edition.eventId),
							label: edition.name,
							description: [edition.days, edition.place].filter(Boolean).join(' · '),
						}))}
						value={chosen}
						onValueChange={setChosen}
					/>
				</>
			)}
		</Modal>
	);
};

export default LinkConEditionsDialog;
