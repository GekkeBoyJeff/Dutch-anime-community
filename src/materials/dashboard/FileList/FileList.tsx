// FileList is files as rows: each with its name as the button that opens it, a line under it (its size, who added it
// and when), a tag and a ⋯ menu, such as the documents of a convention or the files that came with a mail.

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
	// A tag after the name ("Staff ziet dit"). Defaults to none.
	tag?: TagProps;
	// Opens the file.
	onOpen: () => void;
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
				<Icon name="file" />
				<span className="file-list-name">
					<Interactive
						value={file.name}
						onClick={file.onOpen}
					/>
					{file.sub && <span className="body is-caption file-list-sub">{file.sub}</span>}
				</span>
				{file.tag && <Tag {...file.tag} />}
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
