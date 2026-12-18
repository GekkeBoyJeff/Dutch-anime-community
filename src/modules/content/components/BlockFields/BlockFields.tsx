// BlockFields is the fields of the chosen block, on the right of the page editor: its name and what is in it on top,
// then its fields in groups ("Momenten", "Kop", "Vlak"), each drawn by its kind (a text, an address, a link, a photo,
// a list …).

import { useEffect, useRef, useState } from 'react';

import type { MenuItem } from '@/materials/components/Menu/Menu';
import PageEditorPanel from '@/modules/content/components/PageEditorPanel/PageEditorPanel';
import PageEditorPanelGroup from '@/modules/content/components/PageEditorPanelGroup/PageEditorPanelGroup';
import { getBlockDefinition } from '@/modules/content/lib/blockDefinitions';
import type { FieldSection } from '@/modules/content/lib/blockEditor';
import { formatBlockSummary } from '@/modules/content/lib/blockLines';
import { copyWithFieldValue, filterVisibleSections, isShown } from '@/modules/content/lib/blockValues';
import { findRequiredPaths } from '@/modules/content/lib/pageProblems';
import type { PageBlock } from '@/modules/content/lib/pageVersion';

import BlockFieldInput, { BlockFieldSlot } from './BlockFieldInput';

// A field asked for by its full path in the block's props: "heading.title", "moments.2.text" for a field of the third
// item of a list (which opens), "picker.tiers.1.benefits.0" for one line. count goes up with every request, so the
// same field can be asked for twice in a row. The page editor makes one after a click on a text or a photo in the page.
export type BlockFieldFocusRequest = {
	path: string;
	count: number;
};

export type BlockFieldsProps = {
	// The chosen block.
	block: PageBlock;
	// Whether the fields can be changed (edit access to "Inhoud").
	canEdit: boolean;
	// The ⋯ menu of the block, the same as in the list of blocks (empty for a block that cannot be arranged).
	menuItems: MenuItem[];
	// Called with the block's new props after every change, and the field it came from, so typing in one field is one
	// step for "Ongedaan maken".
	onChange: (props: PageBlock['props'], fieldPath: string) => void;
	// A field to bring into view, focus and mark for a moment, after a click on its text or photo in the preview (see
	// BlockFieldFocusRequest). Defaults to none.
	focusRequest?: BlockFieldFocusRequest;
};

// How long a field asked for stays marked, in milliseconds.
const FOCUS_MARK_TIME = 1200;

type BlockFieldsSectionProps = {
	// The group as the block's editor file describes it: its title, a line and its fields.
	section: FieldSection;
	// The chosen block, whose props the fields read and change.
	block: PageBlock;
	// Whether the fields are locked, for someone who may only read.
	disabled: boolean;
	// The field being asked for now (see BlockFieldFocusRequest). Defaults to none.
	focusRequest?: BlockFieldFocusRequest;
	// Called with the block's new props and the path of the field they came from.
	onChange: (props: PageBlock['props'], fieldPath: string) => void;
};

// One group of the block's fields under its title: each field that does something for this block, in its slot. A
// photo, a link or a few lines whose name the group's title already says leave their own name out.
const BlockFieldsSection = ({
	section,
	block,
	disabled,
	focusRequest,
	onChange,
}: BlockFieldsSectionProps) => {
	return (
		<PageEditorPanelGroup
			title={section.title}
			text={section.text}
		>
			{section.fields.filter((blockField) => isShown(blockField.onlyFor, block.props)).map((blockField) => (
				<BlockFieldSlot
					key={blockField.path}
					fullPath={blockField.path}
					focusRequest={focusRequest}
				>
					<BlockFieldInput
						field={blockField}
						fullPath={blockField.path}
						holder={block.props}
						disabled={disabled}
						isRequired={findRequiredPaths(section.fields, block.props).includes(blockField.path)}
						focusRequest={focusRequest}
						isLabelHidden={'label' in blockField && blockField.label === section.title}
						onChange={(value) => onChange(copyWithFieldValue(block.props, blockField, value), blockField.path)}
					/>
				</BlockFieldSlot>
			))}
		</PageEditorPanelGroup>
	);
};

// The head has the same ⋯ menu as in the list. Everything is a field of the block: nothing on the page is free-form. A
// group or field that does nothing for this block (the photo of a header with the house rules) is left out; a block
// without fields says where its content comes from.
const BlockFields = ({
	block,
	canEdit,
	menuItems,
	onChange,
	focusRequest,
}: BlockFieldsProps) => {
	const definition = getBlockDefinition(block);
	const sections = filterVisibleSections(definition, block.props);
	const panel = useRef<HTMLElement>(null);
	// The last request that was handled. A request that was there when the block was chosen is an old one.
	const [handledCount, setHandledCount] = useState(focusRequest?.count);
	const activeRequest = focusRequest && focusRequest.count !== handledCount ? focusRequest : undefined;

	// A new request: the lists have opened the item it is in while rendering; now the field is brought into view, gets
	// the focus and stays marked for a moment. A path that is not there does nothing.
	useEffect(() => {
		if (!activeRequest) {
			return undefined;
		}

		const slot = panel.current?.querySelector(`[data-field-path="${CSS.escape(activeRequest.path)}"]`);
		// The place to type comes first: a line starts with its drag handle, a button. A photo field has only a button.
		const control = slot?.querySelector<HTMLElement>('input, textarea') ?? slot?.querySelector<HTMLElement>('button');

		slot?.scrollIntoView({
			block: 'nearest',
			behavior: 'smooth',
		});
		control?.focus({ preventScroll: true });

		const timer = window.setTimeout(() => setHandledCount(activeRequest.count), FOCUS_MARK_TIME);

		return () => window.clearTimeout(timer);
	}, [activeRequest]);

	return (
		<PageEditorPanel
			ref={panel}
			tile={{ definition }}
			title={definition.label}
			text={formatBlockSummary(block)}
			ariaLabel={`Velden van ${definition.label}`}
			menuItems={canEdit ? menuItems : undefined}
			note={definition.sections.length === 0 ? 'Dit blok haalt zijn inhoud ergens anders vandaan.' : undefined}
			className="block-fields"
		>
			{sections.map((section) => (
				<BlockFieldsSection
					key={section.title}
					section={section}
					block={block}
					disabled={!canEdit}
					focusRequest={activeRequest}
					onChange={onChange}
				/>
			))}
		</PageEditorPanel>
	);
};

export default BlockFields;
