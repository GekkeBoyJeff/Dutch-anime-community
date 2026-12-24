import { classNames } from '@/lib/classNames';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import type { CategoryColor } from '@/materials/dashboard/Category/Category';
import type { BlockEditor, BlockGroup } from '@/modules/content/lib/blockEditor';

export type BlockIconProps = {
	// The kind of block whose icon and group colour it shows. Defaults to none: then icon, on light grey.
	definition?: BlockEditor;
	// The icon on a light grey square, for what is no block. Defaults to none: then the block's own icon.
	icon?: IconName;
};

// The colour and the icon of each group of "Blok toevoegen".
const GROUP_LOOKS: Record<BlockGroup, { color: CategoryColor; icon: IconName }> = {
	heads: {
		color: 'blue',
		icon: 'file',
	},
	text: {
		color: 'purple',
		icon: 'book',
	},
	cards: {
		color: 'green',
		icon: 'layers',
	},
	lists: {
		color: 'teal',
		icon: 'list',
	},
	pictures: {
		color: 'pink',
		icon: 'image',
	},
	eventsAndPosts: {
		color: 'yellow',
		icon: 'calendar',
	},
	forms: {
		color: 'grey',
		icon: 'mail',
	},
};

/**
 * BlockIcon is the icon of a kind of block on a square in the colour of its group in "Blok toevoegen", or an icon on a
 * light grey square for what is no block (the page itself, its versions, its changes), so the same kind of thing looks
 * the same in the list of blocks, above its fields and in "Blok toevoegen".
 *
 * A block the editor does not know, or no group, gets the light grey square too.
 */
const BlockIcon = ({
	definition,
	icon,
}: BlockIconProps) => {
	const look = definition?.group ? GROUP_LOOKS[definition.group] : undefined;

	return (
		<span className={classNames('block-icon', look && `is-${look.color}`)}>
			<IconMark
				icon={icon ?? definition?.icon ?? look?.icon ?? 'file'}
				tone={look ? 'default' : 'muted'}
				shape="square"
			/>
		</span>
	);
};

export default BlockIcon;
