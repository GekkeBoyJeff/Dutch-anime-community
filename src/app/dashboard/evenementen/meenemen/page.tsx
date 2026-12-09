'use client';

// 'use client' makes this page also run in the browser: it reads ?id= and loads the con's packing list there.

import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { conventionQuery } from '@/lib/loadConvention';
import type { ConventionStaff } from '@/lib/loadConvention';
import { buildEventPageUrl } from '@/lib/loadEvents';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { useAddPackingItem } from './_data/useAddPackingItem';
import { useRemovePackingItem } from './_data/useRemovePackingItem';
import { useTickPackingItem } from './_data/useTickPackingItem';

import '../events.scss';
import './packing.scss';

// "Evenementen › Meenemen", at /dashboard/evenementen/meenemen/?id=…: what the con's staff brings, and who brings it.
// Everyone ticks only their own things, because only who brings a thing knows it is packed; the event team adds and
// removes things.

type PackingStatusTagProps = {
	// Whether the thing is packed: "Ingepakt" in green, otherwise "Nog niet" in yellow.
	isPacked: boolean;
};

// The tag beside a thing on the list: packed or not yet.
const PackingStatusTag = ({ isPacked }: PackingStatusTagProps) => (
	<Tag
		value={isPacked ? 'Ingepakt' : 'Nog niet'}
		tone={isPacked ? 'good' : 'yellow'}
		isPill
	/>
);

// The database refuses a tick on someone else's thing too (the update policy on packing_list); the lock on the page
// only shows it.
const PackingPage = () => {
	const searchParams = useSearchParams();
	const eventId = Number(searchParams.get('id'));
	const { modules, own } = useDashboard();
	const canEdit = hasEditAccess(modules, '/dashboard/evenementen/');
	const packing = useQuery({
		...conventionQuery(eventId, own.id),
		// "Meenemen" is for the con's staff and the event team: for anyone else the con counts as missing.
		select: (convention) => (convention && (convention.ownStaffId !== undefined || canEdit) ? convention : null),
	});
	const tickItem = useTickPackingItem(eventId, own.id);
	const addItem = useAddPackingItem();
	const removeItem = useRemovePackingItem();
	const [newName, setNewName] = useState('');
	const [newBringer, setNewBringer] = useState<string | null>(null);
	const eventName = packing.data?.loaded.event.name;
	const allItems = packing.data?.packing ?? [];
	const packedCount = allItems.filter((item) => item.is_packed).length;

	const handleTick = (itemId: number, isPacked: boolean) => tickItem.mutate({
		itemId,
		isPacked,
	});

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
					url: '/dashboard/evenementen/',
				},
			}}
		>
			{(convention) => {
				const { packing: items, staff } = convention;
				const findBringer = (staffId: number): ConventionStaff | undefined => staff.find((person) => person.id === staffId);
				const ownItems = items.filter((item) => item.staff_id === convention.ownStaffId);
				const others = items.filter((item) => item.staff_id !== convention.ownStaffId);

				return (
					<div className="packing-list">
						{items.length === 0 && <p className="body is-small">Er staat nog niets op de lijst.</p>}

						{items.length > 0 && (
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
										const bringer = findBringer(item.staff_id);
										const isMine = item.staff_id === convention.ownStaffId;

										return (
											<tr key={item.id}>
												<td className="packing-table-cell">
													<span className="packing-table-label">
														<Checkbox
															checked={item.is_packed}
															isLocked={!isMine}
															ariaLabel={`${item.name} ingepakt`}
															onCheckedChange={isMine ? (checked) => handleTick(item.id, checked) : undefined}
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
													<PackingStatusTag isPacked={item.is_packed} />
												</td>
												{canEdit && (
													<td className="packing-table-cell">
														<Button
															variant="outline"
															size="small"
															icon="trash"
															ariaLabel={`${item.name} weghalen`}
															onClick={() => removeItem.mutate(item.id)}
														/>
													</td>
												)}
											</tr>
										);
									})}
								</tbody>
							</table>
						)}

						{convention.ownStaffId !== undefined && (
							<Card
								variant="outline"
								title={`Bij jou · ${ownItems.filter((item) => item.is_packed).length} van ${ownItems.length}`}
								className="packing-cards"
							>
								{ownItems.length === 0 && <p className="body is-small">Jij hoeft niets mee te nemen.</p>}
								{ownItems.map((item) => (
									<Checkbox
										key={item.id}
										variant="row"
										label={item.name}
										description="Bij jou"
										checked={item.is_packed}
										onCheckedChange={(checked) => handleTick(item.id, checked)}
									/>
								))}
							</Card>
						)}

						{others.length > 0 && (
							<Card
								variant="outline"
								title="Bij de anderen"
								className="packing-cards"
							>
								<ul className="events-people">
									{others.map((item) => {
										const bringer = findBringer(item.staff_id);

										return (
											<li
												key={item.id}
												className="events-people-item"
											>
												<Avatar
													src={bringer?.avatarUrl}
													size={32}
												/>
												<span className="events-people-name">
													<span className="body is-small">{item.name}</span>
													<span className="body is-caption events-people-sub">{`Bij ${bringer?.name ?? 'iemand'}`}</span>
												</span>
												<PackingStatusTag isPacked={item.is_packed} />
											</li>
										);
									})}
								</ul>
							</Card>
						)}

						<Hint
							icon="lock"
							text="Je vinkt alleen je eigen spullen af. De rest zie je, met een slot: dat doet wie het meeneemt."
						/>

						{canEdit && (
							<Card
								variant="outline"
								title="Iets toevoegen"
							>
								<div className="events-form-pair">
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
								</div>
								<Button
									variant="outline"
									size="small"
									value="Toevoegen"
									icon="plus"
									disabled={!newName.trim() || !newBringer || addItem.isPending}
									onClick={handleAdd}
								/>
							</Card>
						)}
					</div>
				);
			}}
		</DashboardPage>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads ?id=
// in the browser.
const PackingPageWithSearchParams = () => (
	<div className="packing">
		<Suspense>
			<PackingPage />
		</Suspense>
	</div>
);

export default PackingPageWithSearchParams;
