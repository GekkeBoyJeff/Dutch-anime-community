'use client';

// 'use client' makes this component also run in the browser: it opens at the pointer of a right-click.

import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';

// The menu of a block that opens at the pointer after a right-click, on the block in the page or on its row in the
// list: adding a block above or under it, and the same actions as its ⋯ menu.

type BlockContextMenuProps = {
	// Where the right-click was, in pixels from the left of the window: the menu opens there.
	x: number;
	// Where the right-click was, in pixels from the top of the window.
	y: number;
	// The actions on the block that was right-clicked.
	items: MenuItem[];
	// Called when the menu closes: an action was chosen, Escape was pressed or someone clicked elsewhere.
	onClose: () => void;
};

// It is the ⋯ Menu, opened from an empty point at the pointer instead of from the round button, so it appears where
// the person clicked: its top-left corner at the pointer, turned left or upwards only where there is no room.
const BlockContextMenu = ({
	x,
	y,
	items,
	onClose,
}: BlockContextMenuProps) => {
	return (
		<Menu
			open
			isAtPointer
			items={items}
			onOpenChange={(isOpen) => {
				if (!isOpen) {
					onClose();
				}
			}}
			// A button of no size, out of the tab order: the menu needs a button to open from and to give the focus back to
			// when it closes.
			trigger={(
				<button
					type="button"
					tabIndex={-1}
					aria-label="Menu van het blok"
					className="block-context-menu"
					// Where the pointer was; no class can know that.
					style={{
						insetInlineStart: x,
						insetBlockStart: y,
					}}
				/>
			)}
		/>
	);
};

export default BlockContextMenu;
