import { classNames } from '@/lib/classNames';
import Interactive from '@/materials/basics/Interactive/Interactive';
import type { Colorset } from '@/materials/basics/Section/Section';
import { COLORSET_NAMES, SECTION_COLORSETS } from '@/modules/content/lib/blockEditor';

type BlockColorsetFieldProps = {
	// The chosen colorset, or empty for the colour the block has itself.
	value: string;
	// Whether the swatches are locked, for someone who may only read.
	disabled: boolean;
	// Called with the colorset, or undefined for "Standaard".
	onValueChange: (value: string | undefined) => void;
};

// The choices of "Vlak": "Standaard" (empty), then the colorsets.
const COLORSET_CHOICES: (Colorset | '')[] = ['', ...SECTION_COLORSETS];

/**
 * "Vlak": the colour set of the block's section on the site, as a row of swatches that each show the colour they give
 * (the swatch takes its colorset's own background), with "Standaard" first: the colour the block has itself.
 */
const BlockColorsetField = ({
	value,
	disabled,
	onValueChange,
}: BlockColorsetFieldProps) => {
	return (
		<div
			className="block-fields-swatches"
			role="group"
			aria-label="Vlak"
		>
			{COLORSET_CHOICES.map((colorset) => (
				<Interactive
					key={colorset || 'own'}
					ariaPressed={value === colorset}
					disabled={disabled}
					onClick={() => onValueChange(colorset || undefined)}
				>
					<span
						className={classNames('block-fields-swatch-color', !colorset && 'is-own')}
						data-colorset={colorset || undefined}
					/>
					{colorset ? COLORSET_NAMES[colorset] : 'Standaard'}
				</Interactive>
			))}
		</div>
	);
};

export default BlockColorsetField;
