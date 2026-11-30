'use client';

// 'use client' makes this component also run in the browser: it follows the pointer and drags rows.

import { useEffect, useRef } from 'react';

import { classNames } from '@/lib/classNames';
import type { PageBlock } from '@/lib/pageVersion';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';

import BlockIcon from './BlockIcon';
import { getBlockDefinition, formatBlockSummary } from './pageBlocks';
import { useDragOrder } from './useDragOrder';

// The blocks of a page on the left of the editor, in their order on the page: each with its name and a line about what
// is in it, to choose, drag to another place, or change through its ⋯ menu. The menu bar stands above them and the
// footer under them: chosen like a block, never moved. Between two rows "+ Blok hier" appears under the pointer (or the
// keyboard) to add a block right there. The chosen row is dark, so it stands out from the row under the pointer.

// Where a dragged block would land: the gap (0 above the first block) and the dragged block's name.
export type BlockDrop = {
	gap: number;
	label: string;
};

// The menu bar or the footer around the blocks: the page's own, or Home's when the page follows Home.
export type BlockListPart = {
	// The menu bar or the footer as a block; its id is 'navigation' or 'footer'.
	block: PageBlock;
	// Whether the page has none of its own and shows Home's.
	isFollowingHome: boolean;
};

type BlockListProps = {
	// The blocks of the page, in their order.
	items: PageBlock[];
	// The block whose fields are open. Defaults to none.
	selectedId?: string;
	// The block under the pointer, here or in the page in the middle: its row lights up as if the pointer were on it.
	// Defaults to none.
	hoveredId?: string;
	// Whether blocks can be dragged, added, duplicated, hidden and removed, by the grip, the ⋯ menu, a right-click and
	// "Blok toevoegen": with edit access to "Inhoud".
	canArrange: boolean;
	// The menu bar, as the row above the blocks.
	navigation: BlockListPart;
	// The footer, as the row under the blocks.
	footer: BlockListPart;
	// Called when a block is chosen.
	onSelect: (id: string) => void;
	// Called when the pointer goes onto a row (with its block) and off it (without), so the page marks that block too.
	onHover: (id?: string) => void;
	// Called with the old and new place of a dragged block.
	onMove: (from: number, to: number) => void;
	// The ⋯ menu of the block at a place: "Dupliceren", "Omhoog", "Omlaag", "Verbergen", "Verwijderen".
	getMenuItems: (index: number) => MenuItem[];
	// Called on a right-click on a row, with its place and the point in the window, to open the block's menu there.
	onMenu: (index: number, x: number, y: number) => void;
	// Called by "Blok toevoegen".
	onAdd: () => void;
	// Called by the + between two rows, with the place of the new block among the blocks (0 above the first) and the
	// words for "Blok toevoegen" ("onder Vragen"); none on a page without blocks.
	onInsert: (at: number, placeLabel?: string) => void;
	// Called while dragging with where the block would land, so the page shows the line too; undefined when it is let go.
	onDropChange: (drop: BlockDrop | undefined) => void;
};

type BlockListInsertProps = {
	// The place of the new block among the blocks: 0 above the first.
	at: number;
	// Where that is in words: "onder Vragen". Defaults to none, on a page without blocks.
	placeLabel?: string;
	// Called when it is pressed, with the place and its words.
	onInsert: (at: number, placeLabel?: string) => void;
};

// "+ Blok hier" between two rows: a thin line with the words in the gap, which shows when the pointer is on it or the
// keyboard reaches it, and opens "Blok toevoegen" for that place. It takes no room of its own, so the rows keep their
// rhythm.
const BlockListInsert = ({
	at,
	placeLabel,
	onInsert,
}: BlockListInsertProps) => {
	return (
		<li className="block-list-insert">
			<button
				type="button"
				className="block-list-insert-button"
				onClick={() => onInsert(at, placeLabel)}
			>
				<span className="block-list-insert-label">
					<Icon name="plus" />
					Blok hier
					{/* A screen reader hears the whole action: "Blok hier toevoegen, onder Vragen". */}
					<VisuallyHidden value={placeLabel ? ` toevoegen, ${placeLabel}` : ' toevoegen'} />
				</span>
			</button>
		</li>
	);
};

type BlockListPartRowProps = {
	// The menu bar or the footer.
	part: BlockListPart;
	// Whether the rows of the blocks have a grip, so this row keeps the same room on its left and lines up with them.
	hasGripSpace: boolean;
	// Whether its fields are open.
	isSelected: boolean;
	// Whether the pointer is on it, here or in the page.
	isHovered: boolean;
	// Called when it is chosen.
	onSelect: (id: string) => void;
	// Called when the pointer goes onto the row and off it.
	onHover: (id?: string) => void;
};

// The row of the menu bar or the footer: chosen like a block, but never dragged, hidden or removed, so it has no grip
// and no ⋯ menu. Its line says when the page follows Home's.
const BlockListPartRow = ({
	part,
	hasGripSpace,
	isSelected,
	isHovered,
	onSelect,
	onHover,
}: BlockListPartRowProps) => {
	const definition = getBlockDefinition(part.block);

	return (
		<li
			className={classNames('block-list-row', 'is-fixed', isSelected && 'is-selected', isHovered && 'is-hovered')}
			// The chosen row takes the dark colour set, so everything in it turns light at once.
			data-colorset={isSelected ? 'dark' : undefined}
			onPointerEnter={() => onHover(part.block.id)}
			onPointerLeave={() => onHover(undefined)}
		>
			{hasGripSpace && (
				<span
					className="block-list-grip"
					aria-hidden="true"
				>
					<Icon name="grip" />
				</span>
			)}
			<button
				type="button"
				className="block-list-choose"
				aria-pressed={isSelected}
				onClick={() => onSelect(part.block.id)}
			>
				<BlockIcon definition={definition} />
				<span className="block-list-text">
					<span className="block-list-name">{definition.label}</span>
					<span className="block-list-summary">{part.isFollowingHome ? 'Volgt Home' : formatBlockSummary(part.block)}</span>
				</span>
				<Icon
					name="chevron-right"
					className="block-list-open"
				/>
			</button>
		</li>
	);
};

// Drag a row anywhere to move it (the others slide aside, the page shows where it lands; on a touch screen by its handle,
// so the list still scrolls), open its ⋯ menu or right-click it for the rest. A hidden block stays in the list, dimmed,
// with a crossed-out eye.
const BlockList = ({
	items,
	selectedId,
	hoveredId,
	canArrange,
	navigation,
	footer,
	onSelect,
	onHover,
	onMove,
	getMenuItems,
	onMenu,
	onAdd,
	onInsert,
	onDropChange,
}: BlockListProps) => {
	const rowsRef = useRef<HTMLOListElement>(null);
	const drag = useDragOrder({ onMove });
	const dragged = drag.draggedIndex === undefined ? undefined : items[drag.draggedIndex];
	const draggedLabel = dragged ? getBlockDefinition(dragged).label : '';

	useEffect(() => {
		if (drag.dropIndex === undefined) {
			onDropChange(undefined);

			return;
		}

		onDropChange({
			gap: drag.dropIndex,
			label: draggedLabel,
		});
	}, [drag.dropIndex, draggedLabel, onDropChange]);

	// A block chosen in the page, or moved with the keys, may be out of sight in a long list: its row comes into view.
	useEffect(() => {
		rowsRef.current?.querySelector('.block-list-row.is-selected')?.scrollIntoView({ block: 'nearest' });
	}, [selectedId, items]);

	return (
		<section
			className={classNames('block-list', drag.draggedIndex !== undefined && 'is-dragging')}
			aria-label="Blokken"
			// The white colour set: on it, a row under the pointer gets a light tint that shows on the white card.
			data-colorset="white"
		>
			<header className="block-list-head">
				<h2 className="title is-h4">Blokken</h2>
				<span className="block-list-count">{items.length}</span>
			</header>

			<ol
				ref={rowsRef}
				className="block-list-rows"
			>
				<BlockListPartRow
					part={navigation}
					hasGripSpace={canArrange}
					isSelected={navigation.block.id === selectedId}
					isHovered={navigation.block.id === hoveredId}
					onSelect={onSelect}
					onHover={onHover}
				/>
				{canArrange && (
					<BlockListInsert
						at={0}
						placeLabel={items[0] ? `boven ${getBlockDefinition(items[0]).label}` : undefined}
						onInsert={onInsert}
					/>
				)}
				{items.map((block, index) => {
					const definition = getBlockDefinition(block);
					const isSelected = block.id === selectedId;

					return [
						<li
							key={block.id}
							ref={drag.getRowRef(index)}
							className={classNames(
								'block-list-row',
								isSelected && 'is-selected',
								block.id === hoveredId && 'is-hovered',
								block.hidden && 'is-hidden',
								canArrange && 'is-draggable',
								drag.draggedIndex === index && 'is-dragging',
							)}
							style={drag.getRowStyle(index)}
							// The chosen row takes the dark colour set, so everything in it, its ⋯ button too, turns light at once.
							data-colorset={isSelected ? 'dark' : undefined}
							{...(canArrange ? drag.getPointerProps(index, items.length) : {})}
							onPointerEnter={() => onHover(block.id)}
							onPointerLeave={() => onHover(undefined)}
							onContextMenu={(event) => {
								if (!canArrange) {
									return;
								}

								event.preventDefault();
								onMenu(index, event.clientX, event.clientY);
							}}
						>
							{canArrange && (
								<button
									type="button"
									className="block-list-grip"
									aria-label={`${definition.label} verplaatsen met de pijltjes`}
									{...drag.getKeyProps(index, items.length)}
								>
									<Icon name="grip" />
								</button>
							)}
							<button
								type="button"
								className="block-list-choose"
								aria-pressed={isSelected}
								onClick={() => onSelect(block.id)}
							>
								<BlockIcon definition={definition} />
								<span className="block-list-text">
									<span className="block-list-name">
										{definition.label}
										{block.hidden && <VisuallyHidden value=", verborgen" />}
									</span>
									<span className="block-list-summary">{formatBlockSummary(block)}</span>
								</span>
								{block.hidden && (
									<Icon
										name="eye-off"
										className="block-list-hidden"
									/>
								)}
								<Icon
									name="chevron-right"
									className="block-list-open"
								/>
							</button>
							{canArrange && (
								<span
									className="block-list-menu"
									data-no-drag
								>
									<Menu
										items={getMenuItems(index)}
										trigger={(
											<Button
												variant="outline"
												size="compact"
												icon="dots"
												ariaLabel={`Meer voor ${definition.label}`}
											/>
										)}
									/>
								</span>
							)}
						</li>,
						canArrange && (
							<BlockListInsert
								key={`${block.id}-insert`}
								at={index + 1}
								placeLabel={`onder ${definition.label}`}
								onInsert={onInsert}
							/>
						),
					];
				})}
				<BlockListPartRow
					part={footer}
					hasGripSpace={canArrange}
					isSelected={footer.block.id === selectedId}
					isHovered={footer.block.id === hoveredId}
					onSelect={onSelect}
					onHover={onHover}
				/>
			</ol>

			{canArrange && (
				<Button
					variant="outline"
					size="compact"
					value="Blok toevoegen"
					icon="plus"
					iconPosition="start"
					isWide
					className="block-list-add"
					onClick={onAdd}
				/>
			)}

			{canArrange && items.length > 1 && (
				<p className="body is-small block-list-hint">
					<Icon name="grip" />
					Sleep een blok om de volgorde te veranderen.
				</p>
			)}
		</section>
	);
};

export default BlockList;
