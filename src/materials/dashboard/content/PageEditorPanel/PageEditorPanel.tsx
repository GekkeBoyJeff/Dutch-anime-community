// PageEditorPanel is one panel on the right of the page editor: a head with the tile, the name and a line about what it
// shows, with its ⋯ menu, and under it what the panel holds, mostly fields in groups (PageEditorPanelGroup). The fields
// of a block, the page itself, its versions and its changes all use it, so every panel has the same head and fades in
// the same way.

import type { ReactNode, Ref } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import BlockIcon from '@/materials/dashboard/content/BlockIcon/BlockIcon';
import type { BlockIconProps } from '@/materials/dashboard/content/BlockIcon/BlockIcon';

export type PageEditorPanelProps = {
	// The square before the name: a block's icon in its group's colour, or an icon on light grey.
	tile: BlockIconProps;
	// The name of what the panel shows ("Tekst met beeld", "Pagina", "Versies").
	title: string;
	// The line under the name: what is in it, or what it is for.
	text: string;
	// What a screen reader calls the panel ("Velden van Tekst met beeld"). Defaults to its title.
	ariaLabel?: string;
	// The ⋯ menu in the head. Defaults to none: no menu.
	menuItems?: MenuItem[];
	// A line at the end of the panel, under what it holds ("Deze pagina was nog nooit live."). Defaults to none.
	note?: string;
	// The consumer's own class on the panel. Defaults to none.
	className?: string;
	// The panel's element, for a consumer that looks for a field in it. Defaults to none.
	ref?: Ref<HTMLElement>;
	// What the panel holds: groups of fields, a list, a text.
	children: ReactNode;
};

const PageEditorPanel = ({
	tile,
	title,
	text,
	ariaLabel,
	menuItems,
	note,
	className,
	ref,
	children,
}: PageEditorPanelProps) => {
	return (
		<section
			ref={ref}
			className={classNames('page-editor-panel', className)}
			aria-label={ariaLabel ?? title}
			// The white colour set, which the basic form fields are drawn for: on it they have their border (theme.scss). In
			// the colour set of the editor around it, a white field on this white card would not show.
			data-colorset="white"
		>
			<header className="page-editor-panel-head">
				<BlockIcon {...tile} />
				<span className="page-editor-panel-title">
					<span className="body page-editor-panel-name">{title}</span>
					<span className="body is-small">{text}</span>
				</span>
				{menuItems && menuItems.length > 0 && (
					<Menu items={menuItems}>
						<Button
							variant="outline"
							size="compact"
							icon="dots"
							ariaLabel={`Meer voor ${title}`}
						/>
					</Menu>
				)}
			</header>

			<div className="page-editor-panel-body">
				{children}
				{note && <p className="body is-small page-editor-panel-note">{note}</p>}
			</div>
		</section>
	);
};

export default PageEditorPanel;
