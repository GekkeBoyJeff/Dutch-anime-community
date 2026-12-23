// FileList is files as rows: each with a file icon, its name, a line under it (its size, who added it and when), a tag, a
// button that saves it and a ⋯ menu, such as the documents of a convention. The whole row opens the file.

import type { TagProps } from '@/materials/basics/Tag/Tag';
import ListItem from '@/materials/components/ListItem/ListItem';
import type { MenuItem } from '@/materials/components/Menu/Menu';

// One file in the list.
export type FileListItem = {
	// A key that stays the same for this row.
	key: string;
	// The file's name ("Plattegrond hal 7.pdf").
	name: string;
	// A line under the name ("880 kB · Name · 4 dec"). Defaults to none.
	sub?: string;
	// A tag at the end of the row ("Staff ziet dit"). Defaults to none.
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
	<ul>
		{items.map((file) => (
			<ListItem
				key={file.key}
				mark={{
					icon: 'file',
					tone: 'orange',
				}}
				title={file.name}
				sub={file.sub}
				tag={file.tag}
				actions={file.onDownload && [{
					variant: 'outline',
					size: 'default',
					icon: 'download',
					ariaLabel: `${file.name} downloaden`,
					onClick: file.onDownload,
				}]}
				menuItems={file.actions}
				onClick={file.onOpen}
			/>
		))}
	</ul>
);

export default FileList;
