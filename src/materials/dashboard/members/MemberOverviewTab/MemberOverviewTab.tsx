// MemberOverviewTab is the tab "Overzicht" of a dossier: the ban first when there is one, where the member stands
// (their yellow and red warns, a ban), their details from Discord, and their whole history.

import type { Dossier, DossierWarn } from '@/data/members/dossier';
import { formatDate, formatWhen } from '@/lib/formatDates';
import { getStandingTag } from '@/lib/members/getStanding';
import Alert from '@/materials/basics/Alert/Alert';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Stack from '@/materials/basics/Stack/Stack';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import MemberHistory, { buildHistory } from '@/materials/dashboard/members/MemberHistory/MemberHistory';
import WarnStatus from '@/materials/dashboard/WarnStatus/WarnStatus';

export type MemberOverviewTabProps = {
	// The member's whole dossier, as the dossier page loaded it.
	dossier: Dossier;
	// Opens "Intrekken" for a warn that counts; only with edit access, and never on your own dossier. Defaults to none.
	onRevoke?: (warn: DossierWarn) => void;
};

// A Discord ID in groups of four digits, so it is easier to read and compare: "4127 0981 3346".
const groupDigits = (discordId: string): string => discordId.replace(/(\d{4})(?=\d)/g, '$1 ');

const MemberOverviewTab = ({
	dossier,
	onRevoke,
}: MemberOverviewTabProps) => {
	const { member, standing, standingBan } = dossier;
	const status = getStandingTag(standing);
	const linkedNames = dossier.links.map((link) => link.other.handle).join(', ');

	return (
		<Stack className="member-overview-tab">
			{standingBan && (
				<Alert
					variant="error"
					title={`Gebannen sinds ${formatDate(standingBan.createdAt, 'dayWithYear')}`}
					value={[
						standingBan.isAlsoInDiscord ? 'In Discord' : 'Alleen in het dashboard',
						standingBan.bannedBy && `door ${standingBan.bannedBy}`,
						standingBan.reason.charAt(0).toLowerCase() + standingBan.reason.slice(1),
					].filter(Boolean).join(' · ')}
				/>
			)}
			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 5,
					}}
				>
					<Stack>
						<Card title="Status">
							<WarnStatus
								status={standingBan ? 'Ban' : status.value}
								tone={status.tone}
								yellow={standing.yellow}
								red={standingBan ? Math.max(standing.red, 2) : standing.red}
							/>
						</Card>
						<Card
							title="Gegevens"
							className="is-hidden"
						>
							<FactList
								items={[
									{
										label: 'Discord',
										value: member.isInServer ? member.handle : `${member.handle} · niet meer in de server`,
									},
									{
										label: 'Discord-ID',
										value: groupDigits(member.discordId),
									},
									{
										label: 'Laatst gezien',
										value: member.lastSeenAt ? formatWhen(member.lastSeenAt, 'day') : 'Onbekend',
									},
									...(linkedNames
										? [{
											label: 'Gekoppeld',
											value: linkedNames,
										}]
										: []),
								]}
							/>
						</Card>
					</Stack>
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
				>
					<MemberHistory items={buildHistory(dossier, onRevoke)} />
				</Column>
			</Columns>
		</Stack>
	);
};

export default MemberOverviewTab;
