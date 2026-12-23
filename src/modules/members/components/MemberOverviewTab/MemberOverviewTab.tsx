// MemberOverviewTab is the tab "Overzicht" of a dossier: the ban first when there is one, where the member stands
// (their yellow and red warns, a ban), their details from Discord, and their whole history.

import { uncapitalize } from '@/lib/capitalize';
import { formatDate, formatWhen } from '@/lib/formatDates';
import Alert from '@/materials/basics/Alert/Alert';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Stack from '@/materials/basics/Stack/Stack';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import MemberHistory, { buildHistory } from '@/modules/members/components/MemberHistory/MemberHistory';
import WarnStatus from '@/modules/members/components/WarnStatus/WarnStatus';
import type { Dossier, DossierWarn } from '@/modules/members/data/dossier';
import { getStandingTag, RED_WARNS_FOR_A_BAN } from '@/modules/members/lib/getStanding';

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
					tone="error"
					title={`Gebannen sinds ${formatDate(standingBan.createdAt, 'dayWithYear')}`}
					text={[
						standingBan.isAlsoInDiscord ? 'In Discord' : 'Alleen in het dashboard',
						standingBan.bannedBy && `door ${standingBan.bannedBy}`,
						uncapitalize(standingBan.reason),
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
								red={standingBan ? Math.max(standing.red, RED_WARNS_FOR_A_BAN) : standing.red}
							/>
						</Card>
						<Card
							title="Gegevens"
							className="is-hidden"
						>
							<FactList
								variant="end-value"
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
									{
										label: 'Gekoppeld',
										value: linkedNames || 'Niemand',
									},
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
