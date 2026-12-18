// PageDiff is what one version of a page changes against another, block by block, in words an editor reads without
// knowing code: per block its name and title, what happened to it (new, removed, moved, changed, hidden), and for a
// field what it was and what it is now. "Naar … sturen?", the changes beside the page while approving, and "Versies"
// all show it.

import { classNames } from '@/lib/classNames';
import type { PageChange, PageChangeGroup } from '@/lib/content/pageChanges';
import { groupChanges } from '@/lib/content/pageChanges';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import type { IconMarkTone } from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';

export type PageDiffProps = {
	// The changes, as findVersionChanges gives them.
	items: PageChange[];
	// Called with a block's id by a click on its name, to go to that block. Defaults to none: the names are no links.
	onGoTo?: (blockId: string) => void;
};

// What happened to a block, from the change that says most: a new or removed block says it all.
const KIND_ORDER: PageChange['kind'][] = ['removed', 'added', 'changed', 'moved', 'hidden', 'shown'];

// The icon in front of a block for what happened to it.
const KIND_ICONS: Record<PageChange['kind'], IconName> = {
	added: 'plus',
	removed: 'trash',
	changed: 'edit',
	moved: 'grip',
	hidden: 'eye-off',
	shown: 'eye',
};

// The colour of that icon: green for what came, red for what went, and grey for a block that only changed.
const KIND_TONES: Record<PageChange['kind'], IconMarkTone> = {
	added: 'green',
	removed: 'red',
	changed: 'muted',
	moved: 'muted',
	hidden: 'muted',
	shown: 'muted',
};

// One line for a change that is not a field: "Erbij, na Lijst van evenementen", "Verplaatst van plek 6 naar 4".
const formatKindLine = (change: PageChange): string | undefined => {
	if (change.kind === 'added') {
		return change.after;
	}

	if (change.kind === 'removed') {
		return 'Weggehaald';
	}

	if (change.kind === 'moved') {
		return `Verplaatst van ${change.before ?? ''} naar ${change.after ?? ''}`;
	}

	if (change.kind === 'hidden') {
		return 'Verborgen op de site';
	}

	if (change.kind === 'shown') {
		return 'Weer zichtbaar op de site';
	}

	// A change without a field ("Andere wijzigingen in dit blok") says it in its own words.
	return change.field ? undefined : change.after;
};

type PageDiffBlockProps = {
	// The changes of one block, or of the page's own settings, under its name.
	group: PageChangeGroup;
	// Called with the block's id by a click on its name. Defaults to none.
	onGoTo?: (blockId: string) => void;
};

// One block in the list: an icon for what happened to it, its name (a link to it when it can be gone to) and title, a
// line per change that is not a field, and per field what it was and what it is now.
const PageDiffBlock = ({
	group,
	onGoTo,
}: PageDiffBlockProps) => {
	const kind = KIND_ORDER.find((each) => group.changes.some((change) => change.kind === each)) ?? 'changed';
	const lines = group.changes.map(formatKindLine).filter((line) => line !== undefined);
	const fields = group.changes.filter((change) => change.kind === 'changed' && change.field);
	const blockId = group.blockId;

	return (
		<li className={classNames('page-diff-block', `is-${kind}`)}>
			<IconMark
				icon={KIND_ICONS[kind]}
				size="xs"
				tone={KIND_TONES[kind]}
			/>
			<div className="page-diff-body">
				<p className="body page-diff-head">
					{onGoTo && blockId ? (
						<Interactive
							value={group.label}
							onClick={() => onGoTo(blockId)}
						/>
					) : (
						<span className="page-diff-name">{group.label}</span>
					)}
					{group.title && (
						<span className="page-diff-title">{`“${group.title}”`}</span>
					)}
				</p>
				{lines.map((line) => (
					<p
						key={line}
						className="body is-small page-diff-line"
					>
						{line}
					</p>
				))}
				{fields.map((change) => (
					<div
						key={change.key}
						className="page-diff-field"
					>
						<p className="body is-small page-diff-field-name">{change.field}</p>
						<p className="body is-small page-diff-was">
							<span className="page-diff-word">Was</span>
							{change.before ? <del>{change.before}</del> : <span className="page-diff-empty">leeg</span>}
						</p>
						<p className="body is-small page-diff-now">
							<span className="page-diff-word">Nu</span>
							{change.after ? <ins className="page-diff-new-value">{change.after}</ins> : <span className="page-diff-empty">leeg</span>}
						</p>
					</div>
				))}
			</div>
		</li>
	);
};

const PageDiff = ({
	items,
	onGoTo,
}: PageDiffProps) => {
	if (items.length === 0) {
		return <p className="body is-small page-diff is-empty">Niets veranderd.</p>;
	}

	return (
		<ol className="page-diff">
			{groupChanges(items).map((group) => (
				<PageDiffBlock
					key={group.key}
					group={group}
					onGoTo={onGoTo}
				/>
			))}
		</ol>
	);
};

export default PageDiff;
