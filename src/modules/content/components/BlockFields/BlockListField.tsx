// A list in a block: one row per item that opens to all its fields, one item open at a time, closed again with the same
// row or "Inklappen"; dragged anywhere on that row (on a touch screen by its handle, so the panel still scrolls), taken
// out with "Weghalen". The handle shows under the pointer and moves the item with the arrow keys. A new item opens
// at once. The items of a fixed list are only changed. A row names its item; a short first field ("4.500+", "2019")
// stands in a tag before it. A list of buttons shows each one as a small copy of its look and icon on the site, with
// where it leads beside it.

import { useState } from 'react';
import type { ReactNode } from 'react';

import { moveItem, useDragOrder } from '@/hooks/useDragOrder';
import { capitalize } from '@/lib/capitalize';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon, { ICON_NAMES } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import FieldSet from '@/materials/forms/FieldSet/FieldSet';
import type { BlockField, BlockList } from '@/modules/content/lib/blockEditor';
import { getItemLine, getItemSubline } from '@/modules/content/lib/blockLines';
import { copyWithFieldValue, copyWithValueAt, getItemsAt, getTextValue, getValueAt, isShown } from '@/modules/content/lib/blockValues';
import { findRequiredPaths } from '@/modules/content/lib/pageProblems';

import BlockFieldInput, { BlockFieldSlot } from './BlockFieldInput';
import type { BlockFieldFocusRequest } from './BlockFields';

// A new item for a list: a copy of the last one with its words, numbers, photos and links emptied, so it has the same
// shape (the rank of a team card, the icon of a point, the look of a button). A choice or a switch keeps the last
// one's, so a new story stands where the last one stood. An icon field starts again at its startValue (an arrow on a
// new button). A list inside it keeps one emptied item, so there is a first
// one to fill in. An item with an id (a question) gets a new one, because the site uses it as a key; so does an anchor
// (a part of the privacy statement), which must differ from the others for its link to jump to it.
const createListItem = (fields: BlockField[], last: unknown): unknown => {
	let item: unknown = structuredClone(last ?? {});

	for (const itemField of fields) {
		if (itemField.kind === 'choice' || itemField.kind === 'toggle') {
			continue;
		}

		if (itemField.kind === 'link') {
			item = copyWithValueAt(copyWithValueAt(item, `${itemField.path}.value`, undefined), `${itemField.path}.url`, undefined);
		} else if (itemField.kind === 'list') {
			const [first] = getItemsAt(item, itemField.path);

			item = copyWithValueAt(item, itemField.path, first === undefined ? [] : [createListItem(itemField.fields, first)]);
		} else if (itemField.kind === 'lines') {
			item = copyWithValueAt(item, itemField.path, []);
		} else if (itemField.kind === 'anchor') {
			item = copyWithValueAt(item, itemField.path, crypto.randomUUID());
		} else if (itemField.kind === 'icon') {
			item = copyWithValueAt(item, itemField.path, itemField.startValue);
		} else {
			item = copyWithValueAt(item, itemField.path, undefined);
		}
	}

	if (item !== null && typeof item === 'object' && 'id' in item) {
		item = copyWithValueAt(item, 'id', crypto.randomUUID());
	}

	return item;
};

type FieldLegendProps = {
	// The field's name, shown over it. Defaults to none: the field stands on its own.
	legend?: string;
	// The field.
	children: ReactNode;
};

// A field with its name over it in a FieldSet, when it has a name to show there; otherwise the field on its own.
export const FieldLegend = ({
	legend,
	children,
}: FieldLegendProps) => {
	if (!legend) {
		return children;
	}

	return (
		<FieldSet
			legend={legend}
			size="compact"
		>
			{children}
		</FieldSet>
	);
};

// The place of the item a field that is asked for stands in ("moments.2.text" asks for item 2 of "moments"), or none
// when the path names no item of this list.
const findRequestedItem = (path: string, fullPath: string, count: number): number | undefined => {
	const [place = ''] = path.slice(fullPath.length + 1).split('.');

	if (!/^\d+$/.test(place) || Number(place) >= count) {
		return undefined;
	}

	return Number(place);
};

// What the row of a list item shows: a short first field ("4.500+", "2019") in a tag, the line and second line that
// name the item from its other fields, and in a list of buttons (its items have a "Soort" at variant) the look and the
// icon of the button as the block gives it on the site.
const describeListItem = (list: BlockList, item: unknown) => {
	const [firstField] = list.fields;
	const isShortFirst = firstField?.kind === 'text' && (firstField.max ?? 99) <= 12;
	const variantField = list.fields.find((itemField) => itemField.kind === 'choice' && itemField.path === 'variant');
	// The look of a button that sets none.
	const defaultVariant = variantField?.kind === 'choice' ? variantField.defaultValue : undefined;
	// What names the item, and its second line, from the fields after a short first one.
	const namedBy = isShortFirst
		? {
			...list,
			fields: list.fields.slice(1),
		}
		: list;

	return {
		isButton: variantField !== undefined,
		tag: isShortFirst ? getTextValue(getValueAt(item, firstField.path)) : '',
		line: getItemLine(namedBy, item),
		subline: getItemSubline(namedBy, item),
		variant: getTextValue(getValueAt(item, 'variant')) || defaultVariant || 'primary',
		buttonIcon: ICON_NAMES.find((name) => name === getValueAt(item, 'icon')),
	};
};

type ListItemBodyProps = {
	// The list field as the block's editor file describes it: its item fields.
	list: BlockList;
	// The open item.
	item: unknown;
	// The path of the item in the block's props: "moments.2".
	itemPath: string;
	// Whether the fields are locked, for someone who may only read.
	disabled: boolean;
	// Whether "Weghalen" shows: the list can be arranged.
	canRemove: boolean;
	// The field being asked for, passed on to the item's fields. Defaults to none.
	focusRequest?: BlockFieldFocusRequest;
	// Called with the item after one of its fields changed.
	onChange: (item: unknown) => void;
	// Called by "Weghalen".
	onRemove: () => void;
	// Called by "Inklappen".
	onClose: () => void;
};

// The fields of an open list item, each with its name, then "Weghalen" and "Inklappen".
const ListItemBody = ({
	list,
	item,
	itemPath,
	disabled,
	canRemove,
	focusRequest,
	onChange,
	onRemove,
	onClose,
}: ListItemBodyProps) => {
	return (
		<div className="block-fields-disclosure-body">
			{list.fields.filter((itemField) => isShown(itemField.onlyFor, item)).map((itemField) => (
				<BlockFieldSlot
					key={itemField.path}
					fullPath={`${itemPath}.${itemField.path}`}
					focusRequest={focusRequest}
				>
					<BlockFieldInput
						field={itemField}
						fullPath={`${itemPath}.${itemField.path}`}
						holder={item}
						disabled={disabled}
						isRequired={findRequiredPaths(list.fields, item).includes(itemField.path)}
						focusRequest={focusRequest}
						hasLegend
						onChange={(value) => onChange(copyWithFieldValue(item, itemField, value))}
					/>
				</BlockFieldSlot>
			))}
			<span className="block-fields-disclosure-actions">
				{canRemove && (
					<Button
						variant="text-danger"
						value="Weghalen"
						className="block-fields-remove"
						onClick={onRemove}
					/>
				)}
				<Button
					variant="text"
					value="Inklappen"
					onClick={onClose}
				/>
			</span>
		</div>
	);
};

type BlockListFieldProps = {
	// The list field as the block's editor file describes it: its item fields, noun, most items and whether it is fixed.
	list: BlockList;
	// The path of the list in the block's props: "moments", or "groups.0.cons" for a list inside an item.
	fullPath: string;
	// The stored items of the list.
	items: unknown[];
	// Whether the list is locked, for someone who may only read.
	disabled: boolean;
	// The field being asked for: the item it is in opens (see BlockFieldFocusRequest). Defaults to none.
	focusRequest?: BlockFieldFocusRequest;
	// Called with all items after an item is changed, added, removed or moved.
	onChange: (items: unknown[]) => void;
};

const BlockListField = ({
	list,
	fullPath,
	items,
	disabled,
	focusRequest,
	onChange,
}: BlockListFieldProps) => {
	const [openIndex, setOpenIndex] = useState<number>();
	// The request that last opened an item, so each request opens its item once and the item can then be closed.
	const [openedFor, setOpenedFor] = useState<number>();

	// A field asked for in an item of this list opens that item. Done while rendering, so a list inside that item opens
	// in the same pass and the field is there when BlockFields looks for it. React allows setting state while rendering
	// when a check stops it from repeating (here openedFor); it then renders again at once.
	if (focusRequest && focusRequest.count !== openedFor && focusRequest.path.startsWith(`${fullPath}.`)) {
		const requested = findRequestedItem(focusRequest.path, fullPath, items.length);

		setOpenedFor(focusRequest.count);

		if (requested !== undefined) {
			setOpenIndex(requested);
		}
	}
	const drag = useDragOrder({
		onMove: (from, to) => {
			onChange(moveItem(items, from, to));
			setOpenIndex(undefined);
		},
	});
	const canArrange = !disabled && !list.isFixed;
	const isFull = list.maxItems !== undefined && items.length >= list.maxItems;
	const isOverFull = list.maxItems !== undefined && items.length > list.maxItems;
	const noun = capitalize(list.noun[0]);

	return (
		<div className="block-fields-list">
			<ol className="block-fields-items">
				{items.map((item, index) => {
					const isOpen = index === openIndex;
					const row = describeListItem(list, item);

					return (
						<li
							// Items have no id of their own; their place in the list is what the fields change.
							key={index}
							ref={drag.getRowRef(index)}
							style={drag.getRowStyle(index)}
							className={classNames(
								'block-fields-disclosure',
								'block-fields-item',
								isOpen && 'is-open',
								canArrange && 'is-draggable',
								drag.draggedIndex === index && 'is-dragging',
							)}
						>
							<div
								className="block-fields-disclosure-head"
								{...(canArrange ? drag.getPointerProps(index, items.length) : {})}
							>
								{canArrange && (
									<Interactive
										className="block-fields-grip"
										icon="grip"
										ariaLabel={`${noun} ${index + 1} verplaatsen met de pijltjes`}
										{...drag.getKeyProps(index, items.length)}
									/>
								)}
								<Interactive
									className="block-fields-disclosure-toggle"
									ariaExpanded={isOpen}
									onClick={() => setOpenIndex(isOpen ? undefined : index)}
								>
									{row.isButton && (
										<span className={classNames('block-fields-item-button', `is-${row.variant}`)}>
											{row.line || 'Nog leeg'}
											{row.buttonIcon && <Icon name={row.buttonIcon} />}
										</span>
									)}
									{!row.isButton && row.tag && <span className="block-fields-item-tag">{row.tag}</span>}
									<span className="block-fields-disclosure-text">
										{!row.isButton && <span className="block-fields-disclosure-line">{row.line || 'Nog leeg'}</span>}
										{row.subline && <span className="block-fields-disclosure-subline">{row.subline}</span>}
									</span>
									<Icon name="chevron-down" />
								</Interactive>
							</div>
							{isOpen && (
								<ListItemBody
									list={list}
									item={item}
									itemPath={`${fullPath}.${index}`}
									disabled={disabled}
									canRemove={canArrange}
									focusRequest={focusRequest}
									onChange={(changed) => onChange(items.with(index, changed))}
									onRemove={() => {
										onChange(items.toSpliced(index, 1));
										setOpenIndex(undefined);
									}}
									onClose={() => setOpenIndex(undefined)}
								/>
							)}
						</li>
					);
				})}
			</ol>
			{canArrange && !isFull && (
				<Button
					variant="dashed"
					size="compact"
					icon="plus"
					value={`${noun} toevoegen`}
					isWide
					onClick={() => {
						onChange([...items, createListItem(list.fields, items.at(-1))]);
						setOpenIndex(items.length);
					}}
				/>
			)}
			{list.maxItems !== undefined && (
				<p className={classNames('body is-small block-fields-list-note', isOverFull && 'is-invalid')}>
					{isOverFull
						? `Te veel: hooguit ${list.maxItems} ${list.noun[1]}. Haal er ${items.length - list.maxItems} weg.`
						: `Hooguit ${list.maxItems} ${list.noun[1]}.`}
				</p>
			)}
		</div>
	);
};

export default BlockListField;
