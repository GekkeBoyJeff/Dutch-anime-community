'use client';

// PackingPage is "Evenementen › Meenemen", at /dashboard/evenementen/meenemen/?id=…: what the con's staff brings, and
// who brings it. Everyone ticks only their own things, because only who brings a thing knows it is packed; the event
// team adds and removes things.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { conventionQuery } from '@/data/events/convention';
import type { ConventionStaff } from '@/data/events/convention';
import { useAddPackingItem, useRemovePackingItem, useTickPackingItem } from '@/data/events/packing';
import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { buildEventPageUrl, EVENTS_URL } from '@/lib/events/buildEventUrls';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import EventPeopleList from '@/materials/dashboard/events/EventPeopleList/EventPeopleList';
import type { EventPerson } from '@/materials/dashboard/events/EventPeopleList/EventPeopleList';
import Hint from '@/materials/dashboard/Hint/Hint';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';
import Field from '@/materials/forms/Field/Field';
import FieldRow from '@/materials/forms/FieldRow/FieldRow';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Tables } from '@/types/database.types';

// The tag beside a thing on the list: "Ingepakt" in green, or "Nog niet" in yellow.
const toPackingTag = (isPacked: boolean): TagProps => ({
	value: isPacked ? 'Ingepakt' : 'Nog niet',
	tone: isPacked ? 'good' : 'yellow',
	isPill: true,
});

type PackingTableProps = {
	// Everything on the list.
	items: Tables<'packing_list'>[];
	// The con's staff, for who brings each thing.
	staff: ConventionStaff[];
	// The viewer's own staff id: only their things can be ticked. Defaults to none.
	ownStaffId?: number;
	// Whether the viewer is on the event team: then each row can be removed.
	canEdit: boolean;
	// Called when the viewer ticks or unticks one of their own things.
	onTick: (itemId: number, isPacked: boolean) => void;
	// Called by the trash button with the thing to remove.
	onRemove: (itemId: number) => void;
};

// The list as a table from a tablet up: what, who brings it, whether it is packed, and for the event team the trash
// button. Someone else's thing shows a lock instead of a box to tick.
const PackingTable = ({
	items,
	staff,
	ownStaffId,
	canEdit,
	onTick,
	onRemove,
}: PackingTableProps) => (
	<table className="packing-table">
		<thead>
			<tr>
				<th
					className="packing-table-heading"
					scope="col"
				>
					Wat
				</th>
				<th
					className="packing-table-heading"
					scope="col"
				>
					Wie neemt het mee
				</th>
				<th
					className="packing-table-heading"
					scope="col"
				>
					Status
				</th>
				{canEdit && (
					<th
						className="packing-table-heading"
						scope="col"
					>
						<VisuallyHidden value="Weghalen" />
					</th>
				)}
			</tr>
		</thead>
		<tbody>
			{items.map((item) => {
				const bringer = staff.find((person) => person.id === item.staff_id);
				const isMine = item.staff_id === ownStaffId;

				return (
					<tr key={item.id}>
						<td className="packing-table-cell">
							<span className="packing-table-label">
								<Checkbox
									checked={item.is_packed}
									isLocked={!isMine}
									ariaLabel={`${item.name} ingepakt`}
									onCheckedChange={isMine ? (checked) => onTick(item.id, checked) : undefined}
								/>
								{item.name}
							</span>
						</td>
						<td className="packing-table-cell">
							<span className="packing-table-label">
								<Avatar
									src={bringer?.avatarUrl}
									size={24}
								/>
								{isMine ? 'Jij' : bringer?.name}
							</span>
						</td>
						<td className="packing-table-cell">
							<Tag {...toPackingTag(item.is_packed)} />
						</td>
						{canEdit && (
							<td className="packing-table-cell">
								<Button
									variant="outline"
									size="small"
									icon="trash"
									ariaLabel={`${item.name} weghalen`}
									onClick={() => onRemove(item.id)}
								/>
							</td>
						)}
					</tr>
				);
			})}
		</tbody>
	</table>
);

type OwnPackingCardProps = {
	// The viewer's own things.
	items: Tables<'packing_list'>[];
	// Called when the viewer ticks or unticks one.
	onTick: (itemId: number, isPacked: boolean) => void;
};

// "Bij jou" on a phone: the viewer's own things, each to tick once it is packed.
const OwnPackingCard = ({
	items,
	onTick,
}: OwnPackingCardProps) => (
	<Card
		variant="outline"
		title={`Bij jou · ${items.filter((item) => item.is_packed).length} van ${items.length}`}
		className="is-hidden"
	>
		{items.length === 0 && <p className="body is-small">Jij hoeft niets mee te nemen.</p>}
		{items.map((item) => (
			<Checkbox
				key={item.id}
				variant="row"
				label={item.name}
				description="Bij jou"
				checked={item.is_packed}
				onCheckedChange={(checked) => onTick(item.id, checked)}
			/>
		))}
	</Card>
);

type OthersPackingCardProps = {
	// The things the others bring.
	items: Tables<'packing_list'>[];
	// The con's staff, for who brings each thing.
	staff: ConventionStaff[];
};

// "Bij de anderen" on a phone: what the rest of the staff brings, with who and whether it is packed.
const OthersPackingCard = ({
	items,
	staff,
}: OthersPackingCardProps) => {
	const people: EventPerson[] = items.map((item) => {
		const bringer = staff.find((person) => person.id === item.staff_id);

		return {
			key: String(item.id),
			avatarUrl: bringer?.avatarUrl,
			name: item.name,
			sub: `Bij ${bringer?.name ?? 'iemand'}`,
			tag: toPackingTag(item.is_packed),
		};
	});

	return (
		<Card
			variant="outline"
			title="Bij de anderen"
			className="is-hidden"
		>
			<EventPeopleList items={people} />
		</Card>
	);
};

type AddPackingItemCardProps = {
	// The con the list belongs to.
	eventId: number;
	// The con's staff, to pick who brings the new thing.
	staff: ConventionStaff[];
};

// "Iets toevoegen" for the event team: what, and who brings it. After adding, the name empties and the bringer stays
// for the next thing.
const AddPackingItemCard = ({
	eventId,
	staff,
}: AddPackingItemCardProps) => {
	const addItem = useAddPackingItem();
	const [newName, setNewName] = useState('');
	const [newBringer, setNewBringer] = useState<string | null>(null);

	const handleAdd = () => {
		if (!newName.trim() || !newBringer) {
			return;
		}

		addItem.mutate({
			eventId,
			name: newName.trim(),
			staffId: Number(newBringer),
		}, { onSuccess: () => setNewName('') });
	};

	return (
		<Card
			variant="outline"
			title="Iets toevoegen"
		>
			<FieldRow>
				<Field label="Wat">
					<TextInput
						size="small"
						maxLength={100}
						placeholder="Tafelkleed"
						value={newName}
						onChange={(change) => setNewName(change.target.value)}
					/>
				</Field>
				<Field label="Wie neemt het mee">
					<Select
						size="small"
						placeholder="Kies iemand uit de staff"
						value={newBringer}
						onValueChange={setNewBringer}
						items={staff.map((person) => ({
							value: String(person.id),
							label: person.name,
						}))}
					/>
				</Field>
			</FieldRow>
			<Button
				variant="outline"
				size="small"
				value="Toevoegen"
				icon="plus"
				disabled={!newName.trim() || !newBringer}
				isPending={addItem.isPending}
				onClick={handleAdd}
			/>
		</Card>
	);
};

// The database refuses a tick on someone else's thing too (the update policy on packing_list); the lock on the page
// only shows it.
const PackingPage = () => {
	const searchParams = useSearchParams();
	const eventId = Number(searchParams.get('id'));
	const { modules, own } = useDashboard();
	const canEdit = hasEditAccess(modules, 'events');
	const packing = useQuery({
		...conventionQuery(eventId, own.id),
		// "Meenemen" is for the con's staff and the event team: for anyone else the con counts as missing.
		select: (convention) => (convention && (convention.ownStaffId !== undefined || canEdit) ? convention : null),
	});
	const tickItem = useTickPackingItem(eventId, own.id);
	const removeItem = useRemovePackingItem();
	const eventName = packing.data?.loaded.event.name;
	const allItems = packing.data?.packing ?? [];
	const packedCount = allItems.filter((item) => item.is_packed).length;

	const handleTick = (itemId: number, isPacked: boolean) => tickItem.mutate({
		itemId,
		isPacked,
	});

	return (
		<div className="packing">
			<DashboardPage
				title="Meenemen"
				parent={eventName
					? {
						value: eventName,
						url: buildEventPageUrl(eventId),
					}
					: undefined}
				facts={eventName ? [{ text: `${eventName} · ${packedCount} van ${allItems.length} ingepakt` }] : []}
				isOwn
				query={packing}
				failedText="Meenemen is niet geladen."
				missing={{
					title: 'Deze pagina bestaat niet',
					text: 'Meenemen is voor de staff van een con.',
					action: {
						value: 'Naar het overzicht',
						url: EVENTS_URL,
					},
				}}
			>
				{(convention) => {
					const { packing: items, staff, ownStaffId } = convention;
					const ownItems = items.filter((item) => item.staff_id === ownStaffId);
					const others = items.filter((item) => item.staff_id !== ownStaffId);

					return (
						<div className="packing-list">
							{items.length === 0 && <p className="body is-small">Er staat nog niets op de lijst.</p>}

							{items.length > 0 && (
								<PackingTable
									items={items}
									staff={staff}
									ownStaffId={ownStaffId}
									canEdit={canEdit}
									onTick={handleTick}
									onRemove={(itemId) => removeItem.mutate(itemId)}
								/>
							)}

							{ownStaffId !== undefined && (
								<OwnPackingCard
									items={ownItems}
									onTick={handleTick}
								/>
							)}

							{others.length > 0 && (
								<OthersPackingCard
									items={others}
									staff={staff}
								/>
							)}

							<Hint
								icon="lock"
								text="Je vinkt alleen je eigen spullen af. De rest zie je, met een slot: dat doet wie het meeneemt."
							/>

							{canEdit && (
								<AddPackingItemCard
									eventId={eventId}
									staff={staff}
								/>
							)}
						</div>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default PackingPage;
