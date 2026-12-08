// The tab "Overzicht" of a dossier: the ban first when there is one, where the member stands (their yellow and red
// warns, a ban), their details from Discord, and their whole history.

import { formatWhen } from '@/lib/formatWhen';
import { getStandingTag } from '@/lib/getStanding';
import Alert from '@/materials/basics/Alert/Alert';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import FactList from '@/materials/components/FactList/FactList';
import WarnStatus from '@/materials/dashboard/WarnStatus/WarnStatus';

import type { Dossier, DossierWarn } from '../_data/loadDossier';

import History, { buildHistory } from './History';

type OverviewTabProps = {
	// The member's dossier.
	dossier: Dossier;
	// Opens "Intrekken" for a warn that counts; only with edit access, and never on your own dossier. Defaults to none.
	onRevoke?: (warn: DossierWarn) => void;
};

const LONG_DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
	year: 'numeric',
});

// A Discord ID in groups of four digits, so it is easier to read and compare: "4127 0981 3346".
const groupDigits = (discordId: string): string => discordId.replace(/(\d{4})(?=\d)/g, '$1 ');

const OverviewTab = ({
	dossier,
	onRevoke,
}: OverviewTabProps) => {
	const { member, standing, standingBan } = dossier;
	const status = getStandingTag(standing);
	const linkedNames = dossier.links.map((link) => link.other.handle).join(', ');

	return (
		<div className="members-stack">
			{standingBan && (
				<Alert
					variant="error"
					title={`Gebannen sinds ${LONG_DATE_FORMAT.format(new Date(standingBan.createdAt))}`}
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
					className="members-stack"
				>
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
						className="dossier-details"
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
									value: member.lastSeenAt ? formatWhen(member.lastSeenAt, false) : 'Onbekend',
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
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
				>
					<History items={buildHistory(dossier, onRevoke)} />
				</Column>
			</Columns>
		</div>
	);
};

export default OverviewTab;
