import { useState } from 'react';

import { formatDate } from '@/lib/formatDates';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import type { IconName } from '@/materials/basics/Icon/Icon';
import TimelineItem from '@/materials/components/TimelineItem/TimelineItem';
import PageDiff from '@/modules/content/components/PageDiff/PageDiff';
import PageEditorPanel from '@/modules/content/components/PageEditorPanel/PageEditorPanel';
import { findVersionChanges } from '@/modules/content/lib/pageChanges';
import type { PageChange } from '@/modules/content/lib/pageChanges';
import type { PageBlock, PageSettings } from '@/modules/content/lib/pageVersion';

// A version of the page that was live, newest first.
export type LivePageVersion = {
	id: number;
	blocks: PageBlock[];
	// When it went live, and the first name of who approved it.
	decidedAt: string;
	approverName: string;
	// The settings of the page in that version, which "Terugzetten" puts back with the blocks.
	settings: PageSettings;
	// The page's own menu bar and footer in that version, put back too. Defaults to none: it followed Home.
	navigation?: PageBlock['props'];
	footer?: PageBlock['props'];
};

export type PageVersionListProps = {
	// The versions that were live, newest first; the first is on the site now.
	items: LivePageVersion[];
	// What the draft in the editor changes against the live page, as "Wijzigingen" shows it.
	changes: PageChange[];
	// The first name of whose draft it is. Defaults to none, when nothing was changed yet: then no "Nu" line shows.
	draftAuthor?: string;
	// The first name of the web developer, who approves what is put back.
	developerName: string;
	// Whether a version can be put back (edit access to "Inhoud").
	canEdit: boolean;
	// Called by "Terugzetten" with the version to put back.
	onRestore: (version: LivePageVersion) => void;
};

// The most changes a line names before it says how many more.
const SHOWN_CHANGES = 2;

// One change in a few words, for the line under a version ("Hier waren we erbij", "Het team: <naam> erbij").
const formatChangePhrase = (change: PageChange): string => {
	if (change.kind === 'added') {
		return `${change.blockLabel} erbij`;
	}

	if (change.kind === 'removed') {
		return `${change.blockLabel} weg`;
	}

	if (change.kind === 'hidden') {
		return `${change.blockLabel} staat verborgen`;
	}

	if (change.kind === 'shown') {
		return `${change.blockLabel} weer zichtbaar`;
	}

	if (change.kind === 'moved') {
		return 'Andere volgorde';
	}

	return change.field ? `${change.blockLabel} · ${change.field.toLowerCase()}` : change.blockLabel;
};

// What changed from one version to the next, as one line ("Hier waren we erbij; Vragen staat verborgen").
const summarizeChanges = (changes: PageChange[]): string => {
	// One line per block is enough: "Zo zijn we gegroeid · titel" and "· intro" read as one change here.
	const phrases = [...new Set(changes.map(formatChangePhrase))];

	if (phrases.length === 0) {
		return 'Niets veranderd';
	}

	const firstPhrases = phrases.slice(0, SHOWN_CHANGES).join('; ');
	const more = phrases.length - SHOWN_CHANGES;

	return more > 0 ? `${firstPhrases} en nog ${more}` : firstPhrases;
};

type PageVersionItemProps = {
	// When it was: "Nu" for the draft, the day it went live for a version.
	when: string;
	// Whose it is: "Concept van <naam>", "Live · goedgekeurd door <naam>".
	who: string;
	// What it changed, in one line.
	what: string;
	// Every change, shown under "Alles wat veranderde".
	changes: PageChange[];
	// The icon in its circle: a pencil for the draft, a globe for what was live.
	icon: IconName;
	// Whether it is on the site now, or the draft on top: its circle is yellow.
	isNow: boolean;
	// Whether its changes are open.
	isOpen: boolean;
	// Called by "Alles wat veranderde" and "Minder".
	onToggle: () => void;
	// Called by "Terugzetten". Defaults to none: the version cannot be put back (the draft, or without edit access).
	onRestore?: () => void;
};

// One version on the line: when, whose and what it changed, a button that opens every change, and "Terugzetten".
const PageVersionItem = ({
	when,
	who,
	what,
	changes,
	icon,
	isNow,
	isOpen,
	onToggle,
	onRestore,
}: PageVersionItemProps) => {
	const actions: ButtonProps[] = [{
		variant: 'outline',
		value: isOpen ? 'Minder' : 'Alles wat veranderde',
		ariaExpanded: isOpen,
		onClick: onToggle,
	}];

	if (onRestore) {
		actions.push({
			variant: 'outline',
			value: 'Terugzetten',
			ariaLabel: `Versie van ${when} terugzetten`,
			onClick: onRestore,
		});
	}

	return (
		<TimelineItem
			icon={icon}
			tone={isNow ? 'yellow' : 'muted'}
			title={when}
			sub={who}
			text={what}
			actions={actions}
		>
			{isOpen && <PageDiff items={changes} />}
		</TimelineItem>
	);
};

/**
 * PageVersionList is "Versies" in the page editor: who changed the page, when, and who approved it, newest first on a
 * line, each with what it changed (open it for every change) and a way to put a version that was live back.
 *
 * On top the draft as it is now; each version that was live can be put back, which makes it the draft. It goes live
 * only when the web developer approves it.
 */
const PageVersionList = ({
	items,
	changes,
	draftAuthor,
	developerName,
	canEdit,
	onRestore,
}: PageVersionListProps) => {
	// The version whose changes are open ('now' for the draft), one at a time.
	const [openKey, setOpenKey] = useState<string>();

	const handleToggle = (key: string) => () => setOpenKey((current) => (current === key ? undefined : key));

	return (
		<PageEditorPanel
			tile={{ icon: 'history' }}
			title="Versies"
			text="Wat er wanneer veranderde, en wie het goedkeurde"
			note={items.length > 0
				? `Terugzetten maakt een nieuw concept van die versie. Het gaat pas live als ${developerName} het goedkeurt.`
				: 'Deze pagina was nog nooit live.'}
		>
			<ol className="page-version-list">
				{draftAuthor && (
					<PageVersionItem
						when="Nu"
						who={`Concept van ${draftAuthor}`}
						what={summarizeChanges(changes)}
						changes={changes}
						icon="edit"
						isNow
						isOpen={openKey === 'now'}
						onToggle={handleToggle('now')}
					/>
				)}
				{items.map((version, index) => {
					const previous = items[index + 1];
					// The oldest version made the page: everything in it is new.
					const versionChanges = findVersionChanges(previous ?? { blocks: [], settings: version.settings }, version);
					const key = String(version.id);

					return (
						<PageVersionItem
							key={version.id}
							when={formatDate(version.decidedAt, 'day')}
							who={`Live · goedgekeurd door ${version.approverName}`}
							what={previous ? summarizeChanges(versionChanges) : 'De pagina gemaakt'}
							changes={versionChanges}
							icon="globe"
							isNow={index === 0 && !draftAuthor}
							isOpen={openKey === key}
							onToggle={handleToggle(key)}
							onRestore={canEdit ? () => onRestore(version) : undefined}
						/>
					);
				})}
			</ol>
		</PageEditorPanel>
	);
};

export default PageVersionList;
