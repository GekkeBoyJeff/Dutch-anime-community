import { Radio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import { matchesSearch } from '@/lib/matchesSearch';
import { BLOCK_PREVIEW_URL } from '@/lib/urls/buildContentUrls';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import TextInput from '@/materials/forms/TextInput/TextInput';
import SitePreview from '@/modules/content/components/SitePreview/SitePreview';
import { BLOCKS, SITE_PARTS } from '@/modules/content/lib/blockDefinitions';
import { BLOCK_GROUPS } from '@/modules/content/lib/blockEditor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';
import type { PageBlock } from '@/modules/content/lib/pageVersion';
import BlockIcon from '@/modules/content/pages/PageEditorPage/BlockIcon/BlockIcon';

export type AddBlockDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// Where the new block goes, said under the title: "onder Vragen" or "boven Vragen". Defaults to none, on an empty
	// page.
	placeLabel?: string;
	// Called with the name of the chosen kind of block ("History").
	onAdd: (blockName: string) => void;
	// Called when it closes.
	onClose: () => void;
};

// The groups of "Blok toevoegen" in their order, and last "Overig" for a block that has no group yet: every block the
// editor knows is always in the list, whether it was given a group or not.
const GROUPS: [string, string][] = [...Object.entries(BLOCK_GROUPS), ['other', 'Overig']];

type AddBlockOptionsProps = {
	// The kinds of block that match the search, by their name.
	items: [string, BlockEditor][];
	// The name of the chosen kind, or null for none.
	value: string | null;
	// Called with the kind that is chosen with a click, Space or the arrow keys.
	onValueChange: (blockName: string | null) => void;
	// Called with a kind that is double-clicked, to add it at once.
	onAdd: (blockName: string) => void;
};

// Each kind is a radio with the icon of its group and its name, all in one radio group with the group names as
// headings, so Tab goes in once and the arrow keys go through every block; a double click adds it at once.
const AddBlockOptions = ({
	items,
	value,
	onValueChange,
	onAdd,
}: AddBlockOptionsProps) => {
	return (
		<BaseRadioGroup
			className="add-block-dialog-groups"
			aria-label="Blokken"
			value={value}
			onValueChange={onValueChange}
		>
			{GROUPS.map(([key, label]) => {
				const inGroup = items.filter(([, definition]) => (definition.group ?? 'other') === key);

				if (inGroup.length === 0) {
					return null;
				}

				return (
					<section
						key={key}
						className="add-block-dialog-group"
					>
						<Title
							text={label}
							size="caption-caps"
							element="h3"
						/>
						<div className="add-block-dialog-options">
							{inGroup.map(([name, definition]) => (
								<Radio.Root
									key={name}
									value={name}
									nativeButton
									render={(
										<Interactive onDoubleClick={() => onAdd(name)} />
									)}
								>
									<BlockIcon definition={definition} />
									{definition.label}
								</Radio.Root>
							))}
						</div>
					</section>
				);
			})}
		</BaseRadioGroup>
	);
};

type AddBlockPreviewProps = {
	// The name of the chosen kind of block, or null for none.
	blockName: string | null;
};

// The chosen block with the content it starts with (its startProps), in one frame of the site that loads at the first
// choice and is given the next block without loading again; without a choice, a line that says where it will show.
const AddBlockPreview = ({
	blockName,
}: AddBlockPreviewProps) => {
	const definition = blockName ? BLOCKS[blockName] : undefined;
	// The chosen block as it would be added, for the frame.
	const previewBlocks: PageBlock[] = blockName
		? [{
			id: 'preview',
			block: blockName,
			props: structuredClone(definition?.startProps ?? {}) as PageBlock['props'],
		}]
		: [];

	return (
		<>
			<div className="add-block-dialog-preview">
				{blockName && (
					<SitePreview
						src={BLOCK_PREVIEW_URL}
						blocks={previewBlocks}
						title={`Voorbeeld van ${definition?.label ?? 'het blok'}`}
						isInert
					/>
				)}
				{!blockName && (
					<EmptyState
						icon="layers"
						title="Nog geen blok gekozen"
						text="Kies er links een, dan zie je hier hoe het op de site staat."
					/>
				)}
			</div>
			{definition && (
				<p className="body is-small add-block-dialog-note">
					{definition.dataFrom
						? `${definition.label} met voorbeeldtekst; de rest komt uit ${definition.dataFrom}.`
						: `${definition.label} met voorbeeldtekst. Na het toevoegen pas je alles aan.`}
				</p>
			)}
		</>
	);
};

/**
 * AddBlockDialog is "Blok toevoegen": every kind of block the editor knows, per group, with a search on its name, and
 * the chosen block beside them as it will look on the site.
 *
 * The list scrolls on its own so "Toevoegen" stays in view; on a phone the frame stands above the list once a block is
 * chosen. The page puts the new block where it was asked for and opens it, so its fields can be filled in right away.
 */
const AddBlockDialog = ({
	open,
	placeLabel,
	onAdd,
	onClose,
}: AddBlockDialogProps) => {
	const [search, setSearch] = useState('');
	const [picked, setPicked] = useState<string | null>(null);
	// The menu bar and the footer are parts of every page, changed on their own record, never added to a page.
	const addable = Object.entries(BLOCKS).filter(([name]) => !(name in SITE_PARTS));
	const matching = addable.filter(([, definition]) => matchesSearch([definition.label], search));

	const handleClose = () => {
		setSearch('');
		setPicked(null);
		onClose();
	};

	const handleAdd = (blockName: string) => {
		onAdd(blockName);
		handleClose();
	};

	return (
		<Modal
			open={open}
			onClose={handleClose}
			size="wide"
			title="Blok toevoegen"
			text={placeLabel
				? `Komt ${placeLabel}. Kies een blok en zie hoe het eruitziet; daarna vul je het in.`
				: 'Kies een blok en zie hoe het eruitziet; daarna vul je het in.'}
			confirmLabel="Toevoegen"
			isConfirmDisabled={!picked}
			onConfirm={() => {
				if (picked) {
					handleAdd(picked);
				}
			}}
			className="add-block-dialog"
		>
			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
					className="add-block-dialog-body"
				>
					<TextInput
						type="search"
						icon="search"
						placeholder="Zoek een blok"
						aria-label="Zoek een blok"
						value={search}
						onChange={(change) => setSearch(change.target.value)}
					/>
					{matching.length > 0 && (
						<AddBlockOptions
							items={matching}
							value={picked}
							onValueChange={setPicked}
							onAdd={handleAdd}
						/>
					)}
					{matching.length === 0 && <p className="body is-small add-block-dialog-none">Geen blok met dat woord.</p>}
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 5,
					}}
					className={classNames('add-block-dialog-aside', picked && 'is-picked')}
				>
					<AddBlockPreview blockName={picked} />
				</Column>
			</Columns>
		</Modal>
	);
};

export default AddBlockDialog;
