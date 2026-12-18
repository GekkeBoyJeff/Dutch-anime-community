// FileList is files as rows or tiles: each with a file icon, its name as the button that opens it, a line under it (its
// size, who added it and when, or that it is being fetched), a tag, a button that saves it, a cross that takes it out
// and a ⋯ menu, such as the documents of a convention or the files that came with a mail.
// A consumer that shows tiles on a surface of its own colour sets --file-list-tile-background and
// --file-list-tile-outline (a box-shadow); not set, a tile is the card colour with a thin line.

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Spinner from '@/materials/basics/Spinner/Spinner';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';

// One file in the list.
export type FileListItem = {
	// A key that stays the same for this row.
	key: string;
	// The file's name, as the button that opens it ("Plattegrond hal 7.pdf").
	name: string;
	// A line under the name ("880 kB · Name · 4 dec"). Defaults to none.
	sub?: string;
	// A tag after the name ("Staff ziet dit"), from a tablet up: on a phone the name needs that room. Defaults to none.
	tag?: TagProps;
	// Whether the file is on its way after a click on it: a spinner takes the place of its icon and "Wordt opgehaald…"
	// the place of its line, and a second click waits. Defaults to false.
	isPending?: boolean;
	// Opens the file.
	onOpen: () => void;
	// Saves the file, from a round button with an arrow down at the end of the row. Defaults to none: no button.
	onDownload?: () => void;
	// Takes the file out, from a cross at its end, such as a file chosen for a mail. Defaults to none: no cross.
	onRemove?: () => void;
	// The ⋯ menu at the end of the row. Defaults to none.
	actions?: MenuItem[];
};

// 'rows': one file under the other with a line between them, each icon on a tile, as the documents of a convention.
// 'tiles': small tiles side by side that wrap to the next line, the whole tile the button, as the files of a mail.
export type FileListVariant = 'rows' | 'tiles';

export type FileListProps = {
	// The files, in the order they show.
	items: FileListItem[];
	// How the files stand (see FileListVariant). Defaults to 'rows'.
	variant?: FileListVariant;
};

const FileList = ({
	items,
	variant = 'rows',
}: FileListProps) => (
	<ul className={classNames('file-list', `is-${variant}`)}>
		{items.map((file) => (
			<li
				key={file.key}
				className={classNames('file-list-item', file.isPending && 'is-pending')}
			>
				{file.isPending && <Spinner ariaLabel={`${file.name} wordt opgehaald`} />}
				{!file.isPending && variant === 'tiles' && <Icon name="file-text" />}
				{!file.isPending && variant === 'rows' && (
					<IconMark
						icon="file"
						size="s"
						tone="orange"
						shape="square"
					/>
				)}
				<span className="file-list-name">
					<Interactive
						value={file.name}
						isPending={file.isPending}
						onClick={file.onOpen}
					/>
					{file.isPending && <span className="body is-caption file-list-sub">Wordt opgehaald…</span>}
					{!file.isPending && file.sub && <span className="body is-caption file-list-sub">{file.sub}</span>}
				</span>
				{file.tag && <Tag {...file.tag} />}
				{file.onDownload && (
					<Button
						variant="outline"
						icon="download"
						ariaLabel={`${file.name} downloaden`}
						onClick={file.onDownload}
					/>
				)}
				{file.onRemove && (
					<Interactive
						className="file-list-remove"
						icon="close"
						value={`${file.name} weghalen`}
						onClick={file.onRemove}
					/>
				)}
				{file.actions && (
					<Menu
						triggerLabel={`Meer acties voor ${file.name}`}
						items={file.actions}
					/>
				)}
			</li>
		))}
	</ul>
);

export default FileList;
