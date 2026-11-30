import type { BlockEditor, BlockGroup } from '@/lib/blockEditor';
import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { CategoryColor } from '@/materials/dashboard/Category/Category';

// The icon of a kind of block on a square in the colour of its group in "Blok toevoegen" (light grey for a block the
// editor does not know), so the same kind of block looks the same in the list of blocks and above its fields.

type BlockIconProps = {
	// The block whose icon and group colour it shows.
	definition: BlockEditor;
	// An extra class for where it is placed. Defaults to none.
	className?: string;
};

// The colour and the icon of each group of "Blok toevoegen".
const GROUP_LOOKS: Record<BlockGroup, { color: CategoryColor; icon: IconName }> = {
	Koppen: {
		color: 'blue',
		icon: 'file',
	},
	Tekst: {
		color: 'plum',
		icon: 'book',
	},
	Kaarten: {
		color: 'green',
		icon: 'layers',
	},
	Lijsten: {
		color: 'teal',
		icon: 'list',
	},
	Beeld: {
		color: 'pink',
		icon: 'image',
	},
	'Agenda en nieuws': {
		color: 'gold',
		icon: 'calendar',
	},
	Formulieren: {
		color: 'grey',
		icon: 'mail',
	},
};

const BlockIcon = ({
	definition,
	className,
}: BlockIconProps) => {
	const look = definition.group ? GROUP_LOOKS[definition.group] : undefined;
	const color = look?.color ?? 'light-grey';

	return (
		<span className={classNames('block-icon', `is-${color}`, className)}>
			<Icon name={definition.icon ?? look?.icon ?? 'file'} />
		</span>
	);
};

export default BlockIcon;
