'use client';

// 'use client' makes this component also run in the browser: it keeps the search and the chosen block in state.

import { Radio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import { useState } from 'react';

import { BLOCK_GROUPS } from '@/lib/blockEditor';
import { classNames } from '@/lib/classNames';
import type { PageBlock } from '@/lib/pageVersion';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Interactive from '@/materials/basics/Interactive/Interactive';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import TextInput from '@/materials/forms/TextInput/TextInput';

import SitePreview from '../../_parts/SitePreview';
import { BLOCKS, SITE_PARTS } from '../_data/pageBlocks';

import BlockIcon from './BlockIcon';

// "Blok toevoegen": every kind of block the editor knows, per group, with a search on its name, and the chosen block
// beside them as it will look on the site.

type AddBlockDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// Where the new block goes, said under the title: "onder Vragen" or "boven Vragen". Defaults to none, on an empty
	// page.
	placeLabel?: string;
	// Called with the name of the chosen kind of block ("History").
	onAdd: (blockName: string) => void;
	// Called when the dialog opens or closes.
	onOpenChange: (open: boolean) => void;
};

// The groups of "Blok toevoegen" in their order, and last "Overig" for a block that has no group yet: every block the
// editor knows is always in the list, whether it was given a group or not.
const GROUPS: [string, string][] = [...Object.entries(BLOCK_GROUPS), ['other', 'Overig']];

// Each kind is a radio with the icon of its group and its name, all in one radio group with the group names as
// headings, so Tab goes in once and the arrow keys go through every block; a double click adds it at once. The list
// scrolls on its own so "Toevoegen" stays in view. The chosen block shows with the content it starts with (its
// startProps), in one frame of the site that loads at the first choice and is given the next block without loading
// again; on a phone that frame stands above the list once a block is chosen. The page puts the new block where it was
// asked for and opens it, so its fields can be filled in right away.
const AddBlockDialog = ({
	open,
	placeLabel,
	onAdd,
	onOpenChange,
}: AddBlockDialogProps) => {
	const [search, setSearch] = useState('');
	const [picked, setPicked] = useState<string | null>(null);
	const query = search.trim().toLowerCase();
	// The menu bar and the footer are parts of every page, changed on their own record, never added to a page.
	const addable = Object.entries(BLOCKS).filter(([name]) => !(name in SITE_PARTS));
	const matching = addable.filter(([, definition]) => !query || definition.label.toLowerCase().includes(query));
	const pickedDefinition = picked ? BLOCKS[picked] : undefined;
	// The chosen block as it would be added, for the frame.
	const previewBlocks: PageBlock[] = picked
		? [{
			id: 'preview',
			block: picked,
			props: structuredClone(pickedDefinition?.startProps ?? {}) as PageBlock['props'],
		}]
		: [];

	const handleOpenChange = (isOpen: boolean) => {
		if (!isOpen) {
			setSearch('');
			setPicked(null);
		}

		onOpenChange(isOpen);
	};

	const handleAdd = () => {
		if (picked) {
			onAdd(picked);
			handleOpenChange(false);
		}
	};

	return (
		<Modal
			open={open}
			onOpenChange={handleOpenChange}
			size="wide"
			title="Blok toevoegen"
			text={placeLabel
				? `Komt ${placeLabel}. Kies een blok en zie hoe het eruitziet; daarna vul je het in.`
				: 'Kies een blok en zie hoe het eruitziet; daarna vul je het in.'}
			confirmLabel="Toevoegen"
			isConfirmDisabled={!picked}
			onConfirm={handleAdd}
			className="add-block"
		>
			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 7,
					}}
					className="add-block-body"
				>
					<TextInput
						type="search"
						size="small"
						icon="search"
						placeholder="Zoek een blok"
						aria-label="Zoek een blok"
						value={search}
						onChange={(change) => setSearch(change.target.value)}
					/>
					{matching.length > 0 && (
						<BaseRadioGroup
							className="add-block-groups"
							aria-label="Blokken"
							value={picked}
							onValueChange={setPicked}
						>
							{GROUPS.map(([key, label]) => {
								const inGroup = matching.filter(([, definition]) => (definition.group ?? 'other') === key);

								if (inGroup.length === 0) {
									return null;
								}

								return (
									<section
										key={key}
										className="add-block-group"
									>
										<h3 className="add-block-group-title">{label}</h3>
										<div className="add-block-options">
											{inGroup.map(([name, definition]) => (
												<Radio.Root
													key={name}
													value={name}
													nativeButton
													render={(
														<Interactive
															onDoubleClick={() => {
																onAdd(name);
																handleOpenChange(false);
															}}
														/>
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
					)}
					{matching.length === 0 && <p className="body is-small add-block-none">Geen blok met dat woord.</p>}
				</Column>
				<Column
					span={{
						default: 12,
						desktop: 5,
					}}
					className={classNames('add-block-aside', picked && 'is-picked')}
				>
					<div className="add-block-preview">
						{picked && (
							<SitePreview
								src="/voorbeeld/?blok"
								blocks={previewBlocks}
								title={`Voorbeeld van ${pickedDefinition?.label ?? 'het blok'}`}
								isInert
							/>
						)}
						{!picked && (
							<EmptyState
								icon="layers"
								title="Nog geen blok gekozen"
								text="Kies er links een, dan zie je hier hoe het op de site staat."
							/>
						)}
					</div>
					{pickedDefinition && (
						<p className="body is-small add-block-note">
							{pickedDefinition.dataFrom
								? `${pickedDefinition.label} met voorbeeldtekst; de rest komt uit ${pickedDefinition.dataFrom}.`
								: `${pickedDefinition.label} met voorbeeldtekst. Na het toevoegen pas je alles aan.`}
						</p>
					)}
				</Column>
			</Columns>
		</Modal>
	);
};

export default AddBlockDialog;
