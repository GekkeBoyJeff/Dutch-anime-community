'use client';

// 'use client' makes this component also run in the browser: "Terugzetten" calls the editor's handler, and which
// version shows its changes is React state.

import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import type { PageBlock, PageSettings } from '@/lib/pageVersion';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';

import type { PageChange } from './pageBlocks';
import { findVersionChanges } from './pageBlocks';
import PageDiff from './PageDiff';

// "Versies" in the page editor: who changed the page, when, and who approved it, newest first on a line, each with what
// it changed (open it for every change) and a way to put a version that was live back.

// A version of the page that was live, newest first.
export type LiveVersion = {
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

type VersionListProps = {
	// The versions that were live, newest first; the first is on the site now.
	items: LiveVersion[];
	// What the concept in the editor changes against the live page, as "Wijzigingen" shows it.
	changes: PageChange[];
	// The first name of whose concept it is. Defaults to none, when nothing was changed yet: then no "Nu" line shows.
	draftAuthor?: string;
	// The first name of the web developer, who approves what is put back.
	developerName: string;
	// Whether a version can be put back (edit access to "Inhoud").
	canEdit: boolean;
	// Called by "Terugzetten" with the version to put back.
	onRestore: (version: LiveVersion) => void;
};

const DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
});

// The most changes a line names before it says how many more.
const SHOWN_CHANGES = 2;

// One change in a few words, for the line under a version ("Hier waren we erbij", "Het team: Lars erbij").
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

// On top the concept as it is now; each version that was live can be put back, which makes it the concept. It goes live
// only when the web developer approves it.
const VersionList = ({
	items,
	changes,
	draftAuthor,
	developerName,
	canEdit,
	onRestore,
}: VersionListProps) => {
	// The version whose changes are open ('now' for the concept), one at a time.
	const [openKey, setOpenKey] = useState<string>();

	const handleToggle = (key: string) => () => setOpenKey((current) => (current === key ? undefined : key));

	return (
		<section
			className="version-list"
			aria-label="Versies"
			// The white colour set, like the page's own panel: on the page background its fields and tags would have no
			// line around them.
			data-colorset="white"
		>
			<header className="editor-panel-head">
				<span className="block-icon is-light-grey">
					<Icon name="history" />
				</span>
				<span className="editor-panel-title">
					<span className="body editor-panel-name">Versies</span>
					<span className="body is-small">Wat er wanneer veranderde, en wie het goedkeurde</span>
				</span>
			</header>

			<div className="editor-panel-body">
				<ol className="version-list-line">
					{draftAuthor && (
						<li className="version-list-item is-now">
							<span className="version-list-dot" />
							<span className="version-list-text">
								<span className="body version-list-when">Nu</span>
								<span className="body is-small">{`Concept van ${draftAuthor}`}</span>
								<span className="body is-small version-list-what">{summarizeChanges(changes)}</span>
								<Interactive
									value={openKey === 'now' ? 'Minder' : 'Alles wat veranderde'}
									ariaExpanded={openKey === 'now'}
									onClick={handleToggle('now')}
									className="version-list-toggle"
								/>
								{openKey === 'now' && (
									<PageDiff items={changes} />
								)}
							</span>
						</li>
					)}
					{items.map((version, index) => {
						const previous = items[index + 1];
						// The oldest version made the page: everything in it is new.
						const versionChanges = findVersionChanges(previous ?? { blocks: [], settings: version.settings }, version);
						const key = String(version.id);
						const when = DATE_FORMAT.format(new Date(version.decidedAt));

						return (
							<li
								key={version.id}
								className={classNames('version-list-item', index === 0 && !draftAuthor && 'is-now')}
							>
								<span className="version-list-dot" />
								<span className="version-list-text">
									<span className="body version-list-when">{when}</span>
									<span className="body is-small">{`Live · goedgekeurd door ${version.approverName}`}</span>
									<span className="body is-small version-list-what">{previous ? summarizeChanges(versionChanges) : 'De pagina gemaakt'}</span>
									<Interactive
										value={openKey === key ? 'Minder' : 'Alles wat veranderde'}
										ariaExpanded={openKey === key}
										onClick={handleToggle(key)}
										className="version-list-toggle"
									/>
									{openKey === key && (
										<PageDiff items={versionChanges} />
									)}
								</span>
								{canEdit && (
									<Interactive
										value="Terugzetten"
										ariaLabel={`Versie van ${when} terugzetten`}
										onClick={() => onRestore(version)}
										className="version-list-restore"
									/>
								)}
							</li>
						);
					})}
				</ol>
				{items.length === 0 && <p className="body is-small editor-panel-group-text">Deze pagina was nog nooit live.</p>}
				{items.length > 0 && (
					<p className="body is-small editor-panel-group-text">
						{`Terugzetten maakt een nieuw concept van die versie. Het gaat pas live als ${developerName} het goedkeurt.`}
					</p>
				)}
			</div>
		</section>
	);
};

export default VersionList;
