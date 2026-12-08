'use client';

// 'use client' makes this tab also run in the browser: removing a link happens there, with the member's session.

import { getSupabase } from '@/lib/supabase';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Link from '@/materials/basics/Link/Link';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import Menu from '@/materials/components/Menu/Menu';
import { notify } from '@/materials/components/Notification/Notification';
import Hint from '@/materials/dashboard/Hint/Hint';

import type { DossierLink, LinkKind } from '../../_data/loadDossier';
import { LINK_KIND_LABELS } from '../../_parts/History';

// The tab "Koppelingen" of a dossier: who this member is linked to, what kind and why, with who added it, and beside
// it what links are for. The same link shows at the other member.

type LinksTabProps = {
	// The name of the member of the dossier.
	name: string;
	// Their links, newest first.
	items: DossierLink[];
	// Shows "Koppeling toevoegen" and the ⋯ menu; only with edit access to Leden.
	canEdit: boolean;
	// Called by "Koppeling toevoegen", to open its dialog.
	onAdd: () => void;
	// Called after a link is removed.
	onChange: () => void;
};

// The colour of the kind of link: who drove someone away stands out the most.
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

// On a phone only the list shows, with one line under it; "Koppeling toevoegen" is then the round button at the bottom
// of the screen (the dossier passes it to the header).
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
		<Columns className="dossier-links">
			<Column
				span={{
					default: 12,
					desktop: 8,
				}}
				className="dossier-links-main"
			>
				<Card
					title={`Gekoppeld aan ${name}`}
					action={canEdit
						? {
							value: 'Koppeling toevoegen',
							icon: 'plus',
							onClick: onAdd,
						}
						: undefined}
				>
					{items.length === 0 && <p className="body is-small members-quiet">Nog geen koppelingen.</p>}
					<ul className="dossier-links-list">
						{items.map((link) => (
							<li
								key={link.id}
								className="dossier-links-list-row"
							>
								<Avatar
									src={link.other.avatarUrl}
									size={40}
								/>
								<div className="dossier-links-list-body">
									<p className="dossier-links-list-head">
										<Link
											url={`/dashboard/leden/lid/?id=${link.other.id}`}
											value={link.other.name}
										/>
										<Tag
											value={LINK_KIND_LABELS[link.kind]}
											tone={KIND_TONES[link.kind]}
											isPill
										/>
									</p>
									<p className="body is-small">{link.note}</p>
									<p className="body is-small members-quiet">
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
				/>
			</Column>
			<Column
				span={{
					default: 12,
					desktop: 4,
				}}
				className="dossier-links-about"
			>
				<Card title="Waar koppelingen voor zijn">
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
