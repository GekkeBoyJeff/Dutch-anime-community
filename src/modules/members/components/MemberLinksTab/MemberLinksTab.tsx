import { formatDate } from '@/lib/formatDates';
import { buildDossierUrl } from '@/lib/urls/buildMemberUrls';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Link from '@/materials/basics/Link/Link';
import Tag from '@/materials/basics/Tag/Tag';
import Card from '@/materials/components/Card/Card';
import Menu from '@/materials/components/Menu/Menu';
import Hint from '@/materials/dashboard/Hint/Hint';
import type { LinkedMember } from '@/modules/members/data/dossier';
import { useRemoveLink } from '@/modules/members/data/links';
import type { LinkKind } from '@/modules/members/lib/linkKinds';
import { LINK_KIND_LABELS } from '@/modules/members/lib/linkKinds';

export type DossierLink = {
	id: number;
	other: LinkedMember;
	kind: LinkKind;
	note: string;
	createdAt: string;
	addedBy?: string;
	// The link to the message in Discord the link is about, when the moderator pasted one.
	messageUrl?: string;
};

export type MemberLinksTabProps = {
	// The member's name, in the title of the card: "Gekoppeld aan Name Surname".
	name: string;
	// Their links, newest first.
	items: DossierLink[];
	// Shows "Koppeling toevoegen" and the ⋯ menu; only with edit access to Leden.
	canEdit: boolean;
	// Opens the dialog "Koppeling toevoegen".
	onAdd: () => void;
};

// The colour of the kind of link: who drove someone away stands out the most.
const KIND_TONES: Record<LinkKind, 'default' | 'yellow' | 'red'> = {
	fight: 'yellow',
	drove_away: 'red',
	same_person: 'default',
	other: 'default',
};

/**
 * MemberLinksTab is the tab "Koppelingen" of a dossier: who this member is linked to, what kind and why, with who added
 * it, and beside it what links are for. The same link shows at the other member.
 *
 * Below the desktop width only the list shows, with one line under it; "Koppeling toevoegen" is then the button in the
 * tab bar (the dossier passes it to the header).
 */
const MemberLinksTab = ({
	name,
	items,
	canEdit,
	onAdd,
}: MemberLinksTabProps) => {
	const removeLink = useRemoveLink();

	return (
		<Columns className="member-links-tab">
			<Column
				span={{
					default: 12,
					desktop: 8,
				}}
				className="member-links-tab-main"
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
					{items.length === 0 && <p className="body is-small member-links-tab-empty">Nog geen koppelingen.</p>}
					<ul className="member-links-tab-list">
						{items.map((link) => (
							<li
								key={link.id}
								className="member-links-tab-row"
							>
								<Avatar
									src={link.other.avatarUrl}
									size={40}
								/>
								<div className="member-links-tab-body">
									<p className="member-links-tab-head">
										<Link
											url={buildDossierUrl(link.other.id)}
											value={link.other.name}
										/>
										<Tag
											value={LINK_KIND_LABELS[link.kind]}
											tone={KIND_TONES[link.kind]}
											isPill
										/>
									</p>
									<p className="body is-small">{link.note}</p>
									<p className="body is-small member-links-tab-meta">
										{[link.addedBy, formatDate(link.createdAt, 'day')].filter(Boolean).join(' · ')}
										{link.messageUrl && ' · '}
										{link.messageUrl && (
											<Link
												url={link.messageUrl}
												value="Bericht in Discord"
												target="_blank"
											/>
										)}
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
												onClick: () => removeLink.mutate(link),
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
				className="is-hidden"
			>
				<Card title="Waar koppelingen voor zijn">
					<p className="body is-small">
						Context tussen leden: wie ruzie had met wie en waarom, wie iemand wegjoeg, of dat twee accounts dezelfde
						persoon zijn. Zo zie je bij een nieuwe melding meteen wat er speelde.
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

export default MemberLinksTab;
