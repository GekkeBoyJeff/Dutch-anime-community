// FileList is files as rows: each with a file icon on a tile, its name as the button that opens it, a line under it
// (its size, who added it and when), a tag, a button that saves it and a ⋯ menu, such as the documents of a convention
// or the files that came with a mail.

import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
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
	// Opens the file.
	onOpen: () => void;
	// Saves the file, from a round button with an arrow down at the end of the row. Defaults to none: no button.
	onDownload?: () => void;
	// The ⋯ menu at the end of the row. Defaults to none.
	actions?: MenuItem[];
};

export type FileListProps = {
	// The files, in the order they show.
	items: FileListItem[];
};

const FileList = ({ items }: FileListProps) => (
	<ul className="file-list">
		{items.map((file) => (
			<li
				key={file.key}
				className="file-list-item"
			>
				<span className="file-list-icon">
					<Icon name="file" />
				</span>
				<span className="file-list-name">
					<Interactive
						value={file.name}
						onClick={file.onOpen}
					/>
					{file.sub && <span className="body is-caption file-list-sub">{file.sub}</span>}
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
