'use client';

// ConventionPage is one convention, at /dashboard/cons/conventie/?id=…: its kind, place, how often it comes back and its
// site in the header, with "Aanpassen" and "Verwijderen", and under it its "Overzicht". It is one static page for every
// convention, because the site is a static export.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { conventionQuery, loadConsEditors, useChangeConvention, useRemoveConvention } from '@/data/cons/conventions';
import type { LoadedConvention } from '@/data/cons/conventions';
import { CONS_URL } from '@/lib/cons/buildConsUrls';
import { CONVENTION_KINDS } from '@/lib/cons/conventionKinds';
import { formatEditionsPerYear } from '@/lib/cons/formatEditionsPerYear';
import { notify } from '@/lib/notify';
import type { MetaItem } from '@/materials/basics/Meta/Meta';
import ConventionDialog from '@/materials/dashboard/cons/ConventionDialog/ConventionDialog';
import type { ConsEditor, ConventionDraft } from '@/materials/dashboard/cons/ConventionDialog/ConventionDialog';
import ConventionOverview from '@/materials/dashboard/cons/ConventionOverview/ConventionOverview';
import DeleteConventionDialog from '@/materials/dashboard/cons/DeleteConventionDialog/DeleteConventionDialog';
import type { DashboardPageHeader } from '@/materials/dashboard/DashboardPage/DashboardPage';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';

// What the convention's header needs besides the convention.
type ConventionHeaderContext = {
	onEdit: () => void;
	onDelete: () => void;
};

// The header: "Conventie" until the convention has loaded, or when it does not exist; then its name and kind, where it
// is, how often it comes back and its site, with "Verwijderen" and "Aanpassen".
const getConventionHeader = (loaded: LoadedConvention | undefined, { onEdit, onDelete }: ConventionHeaderContext): DashboardPageHeader => {
	if (!loaded) {
		return { title: 'Conventie' };
	}

	const { convention } = loaded;
	const kind = CONVENTION_KINDS[convention.kind];
	const facts: MetaItem[] = [
		{
			icon: 'map-pin',
			text: convention.place,
		},
		{
			icon: 'calendar',
			text: formatEditionsPerYear(convention.editions_per_year),
		},
	];

	if (convention.website) {
		facts.push({
			icon: 'globe',
			text: convention.website,
		});
	}

	return {
		title: convention.name,
		tag: {
			value: kind.label,
			tone: kind.tone,
		},
		facts,
		actions: [
			{
				value: 'Verwijderen',
				variant: 'text-danger',
				icon: 'trash',
				onClick: onDelete,
			},
			{
				value: 'Aanpassen',
				icon: 'edit',
				onClick: onEdit,
			},
		],
	};
};

// The convention as "Aanpassen" starts: as it is saved.
const toConventionDraft = ({ convention }: LoadedConvention): ConventionDraft => ({
	name: convention.name,
	kind: convention.kind,
	place: convention.place,
	editionsPerYear: convention.editions_per_year,
	website: convention.website ?? '',
	contactMemberId: convention.contact_member_id,
});

// "Aanpassen" first loads who may keep the contact, so the dialog opens with that choice and does not change while it
// is open. After "Verwijderen" the page goes back to the list.
const ConventionPage = () => {
	const searchParams = useSearchParams();
	const router = useRouter();
	const conventionId = Number(searchParams.get('id'));
	const convention = useQuery(conventionQuery(conventionId));
	const change = useChangeConvention();
	const remove = useRemoveConvention();
	// The members "Bij DAC" offers; the dialog "Aanpassen" is open while they are here.
	const [editors, setEditors] = useState<ConsEditor[]>();
	const [isDeleteOpen, setIsDeleteOpen] = useState(false);

	const handleEdit = async () => {
		try {
			setEditors(await loadConsEditors());
		} catch {
			notify({
				type: 'error',
				title: 'Niet geladen wie het contact kan houden. Probeer het opnieuw.',
			});
		}
	};

	const handleChange = (draft: ConventionDraft) => change.mutate({
		conventionId,
		draft,
	}, {
		onSuccess: () => setEditors(undefined),
	});

	const handleRemove = (loaded: LoadedConvention) => remove.mutate(loaded.convention, {
		onSuccess: () => router.push(CONS_URL),
	});

	return (
		<DashboardPage
			{...getConventionHeader(convention.data ?? undefined, {
				onEdit: handleEdit,
				onDelete: () => setIsDeleteOpen(true),
			})}
			query={convention}
			failedText="De conventie is niet geladen."
			missing={{
				title: 'Deze conventie bestaat niet',
				text: 'Misschien is hij verwijderd, of klopt de link niet.',
				action: {
					value: 'Naar Cons',
					url: CONS_URL,
				},
			}}
		>
			{(loaded) => (
				<>
					<ConventionOverview convention={loaded} />

					{editors && (
						<ConventionDialog
							convention={toConventionDraft(loaded)}
							editors={editors}
							isPending={change.isPending}
							onClose={() => setEditors(undefined)}
							onConfirm={handleChange}
						/>
					)}

					{isDeleteOpen && (
						<DeleteConventionDialog
							convention={loaded}
							isPending={remove.isPending}
							onClose={() => setIsDeleteOpen(false)}
							onConfirm={() => handleRemove(loaded)}
						/>
					)}
				</>
			)}
		</DashboardPage>
	);
};

export default ConventionPage;
