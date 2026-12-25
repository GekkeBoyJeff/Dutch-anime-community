import { moveItem, useDragOrder } from '@/hooks/useDragOrder';
import { capitalize } from '@/lib/capitalize';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Field from '@/materials/forms/Field/Field';
import FieldSet from '@/materials/forms/FieldSet/FieldSet';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { BlockField } from '@/modules/content/lib/blockEditor';
import { getTextValue } from '@/modules/content/lib/blockValues';

import type { BlockFieldFocusRequest } from './BlockFields';

type BlockLinesFieldProps = {
	// The lines field as the block's editor file describes it: its label, hint, noun and most characters.
	field: BlockField & { kind: 'lines' };
	// The path of the lines in the block's props; a line is this path and its number from 0.
	fullPath: string;
	// The stored lines; anything but a list shows as no lines.
	value: unknown;
	// Whether the lines are locked, for someone who may only read.
	disabled: boolean;
	// The field being asked for, to mark its line (see BlockFieldFocusRequest).
	focusRequest?: BlockFieldFocusRequest;
	// The name above the lines is only read out, not shown, because the head of their group already says it ("Feiten"
	// under "Feiten"). Defaults to false.
	isLabelHidden?: boolean;
	// Called with all lines after a line is typed in, added, removed or moved.
	onValueChange: (value: string[]) => void;
};

// What is wrong with one line, or nothing: empty, or longer than the most characters it may hold.
const findLineProblem = (line: string, max: number | undefined): string | undefined => {
	if (!line.trim()) {
		return 'Leeg: vul hem in of haal hem weg.';
	}

	if (max !== undefined && line.length > max) {
		return `Te lang: ${line.length} tekens, hooguit ${max}.`;
	}

	return undefined;
};

/**
 * A few short lines, each typed (what you get with an amount, what a person is responsible for): added, removed and
 * dragged into an order by their handle. Each line is a basic Field with a TextInput, which says at once when it is too
 * long or left empty.
 */
const BlockLinesField = ({
	field,
	fullPath,
	value,
	disabled,
	focusRequest,
	isLabelHidden = false,
	onValueChange,
}: BlockLinesFieldProps) => {
	const lines = Array.isArray(value) ? value.map(getTextValue) : [];
	const drag = useDragOrder({
		onMove: (from, to) => onValueChange(moveItem(lines, from, to)),
	});
	const noun = capitalize(field.noun[0]);

	return (
		<div className="block-fields-lines-field">
			<FieldSet
				legend={field.label}
				size="compact"
				isLegendHidden={isLabelHidden}
			>
				{field.hint && <p className="body is-small block-fields-hint">{field.hint}</p>}
				<ol className="block-fields-lines">
					{lines.map((line, index) => {
						const problem = findLineProblem(line, field.max);

						return (
							<li
								// Lines have no id of their own; their place in the list is what the inputs change.
								key={index}
								ref={drag.getRowRef(index)}
								style={drag.getRowStyle(index)}
								data-field-path={`${fullPath}.${index}`}
								className={classNames(
									'block-fields-line',
									focusRequest?.path === `${fullPath}.${index}` && 'is-flashed',
									drag.draggedIndex === index && 'is-dragging',
								)}
							>
								{!disabled && (
									<Interactive
										className="block-fields-grip"
										icon="grip"
										ariaLabel={`${noun} ${index + 1} verplaatsen met de pijltjes`}
										{...drag.getHandleProps(index, lines.length)}
									/>
								)}
								<span className="block-fields-line-field">
									<Field
										error={problem}
										isInvalid={problem !== undefined}
									>
										<TextInput
											size="compact"
											aria-label={`${noun} ${index + 1}`}
											value={line}
											disabled={disabled}
											onValueChange={(text) => onValueChange(lines.with(index, text))}
										/>
									</Field>
								</span>
								{!disabled && (
									<Interactive
										className="block-fields-line-remove"
										icon="close"
										ariaLabel={`${noun} ${index + 1} weghalen`}
										onClick={() => onValueChange(lines.toSpliced(index, 1))}
									/>
								)}
							</li>
						);
					})}
				</ol>
				{!disabled && (
					<Button
						variant="dashed"
						size="compact"
						icon="plus"
						value={`${noun} toevoegen`}
						isWide
						onClick={() => onValueChange([...lines, ''])}
					/>
				)}
			</FieldSet>
		</div>
	);
};

export default BlockLinesField;
