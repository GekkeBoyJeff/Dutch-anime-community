'use client';

// 'use client' makes this tab also run in the browser: removing a koppeling happens there, with the member's session.

import Link from 'next/link';

import { getSupabase } from '@/lib/supabase';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import Menu from '@/materials/components/Menu/Menu';
import { notify } from '@/materials/components/Notification/Notification';
import Hint from '@/materials/dashboard/Hint/Hint';

import { LINK_KIND_LABELS } from './History';
import type { DossierLink, LinkKind } from './loadDossier';

// The tab "Koppelingen" of a dossier: who this member is linked to, what kind and why, with who added it, and beside
// it what koppelingen are for. The same koppeling shows at the other member.

type LinksTabProps = {
	// The name of the member of the dossier.
	name: string;
	// Their koppelingen, newest first.
	items: DossierLink[];
	// Shows "Koppeling toevoegen" and the ⋯ menu; only with edit access to Leden.
	canEdit: boolean;
	// Called by "Koppeling toevoegen", to open its dialog.
	onAdd: () => void;
	// Called after a koppeling is removed.
	onChange: () => void;
};

// The colour of the kind of koppeling: who drove someone away stands out the most.
const KIND_TONES: Record<LinkKind, 'default' | 'yellow' | 'red'> = {
	fight: 'yellow',
	drove_away: 'red',
	same_person: 'default',
	other: 'default',
};

const DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
});

// On a phone only the list shows, with one line under it; "Koppeling toevoegen" is then in the bar at the bottom of the
// screen (the dossier passes it to the header).
const LinksTab = ({
	name,
	items,
	canEdit,
	onAdd,
	onChange,
}: LinksTabProps) => {
	const handleRemove = async (link: DossierLink) => {
		const { error } = await getSupabase().from('member_links').delete().eq('id', link.id);

		if (error) {
			notify({
				title: 'Weghalen lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
			return;
		}

		notify({ title: `De koppeling met ${link.other.name} is weggehaald.` });
		onChange();
	};

	return (
		<Columns>
			<Column
				span={{
					default: 12,
					desktop: 8,
				}}
			>
				<Card>
					<div className="leden-card-head leden-links-title">
						<h2 className="title is-h4">{`Gekoppeld aan ${name}`}</h2>
						{canEdit && (
							<Button
								variant="outline"
								size="small"
								value="Koppeling toevoegen"
								icon="plus"
								onClick={onAdd}
							/>
						)}
					</div>
					{items.length === 0 && <p className="body is-small leden-quiet">Nog geen koppelingen.</p>}
					<ul className="leden-links">
						{items.map((link) => (
							<li key={link.id}>
								<Avatar
									src={link.other.avatarUrl}
									size={40}
								/>
								<div className="leden-links-body">
									<p className="leden-links-head">
										<Link href={`/dashboard/leden/lid/?id=${link.other.id}`}>{link.other.name}</Link>
										<Tag
											value={LINK_KIND_LABELS[link.kind]}
											tone={KIND_TONES[link.kind]}
											isPill
										/>
									</p>
									<p className="body is-small">{link.note}</p>
									<p className="body is-small leden-quiet">
										{[link.addedBy, DAY_FORMAT.format(new Date(link.createdAt)), link.ticketNumber].filter(Boolean).join(' · ')}
									</p>
								</div>
								{canEdit && (
									<Menu
										triggerLabel={`Meer over de koppeling met ${link.other.name}`}
										items={[
											{
												label: 'Weghalen',
												icon: 'trash',
												isDanger: true,
												onClick: () => handleRemove(link),
											},
										]}
									/>
								)}
							</li>
						))}
					</ul>
				</Card>
				<Hint
					icon="users"
					text="Een koppeling staat bij allebei."
					className="leden-links-hint"
				/>
			</Column>
			<Column
				span={{
					default: 12,
					desktop: 4,
				}}
				className="leden-links-about"
			>
				<Card header={<h2 className="title is-h4">Waar koppelingen voor zijn</h2>}>
					<p className="body is-small">
						Context tussen leden: wie ruzie had met wie en waarom, wie iemand wegjoeg, of dat twee accounts dezelfde
						persoon zijn. Zo zie je bij een nieuw ticket meteen wat er speelde.
					</p>
					<Hint
						icon="users"
						text="Een koppeling staat bij allebei. Elke yakuza leest en voegt toe."
					/>
				</Card>
			</Column>
		</Columns>
	);
};

export default LinksTab;
