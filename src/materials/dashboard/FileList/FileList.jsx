import ListItem from '@/materials/components/ListItem/ListItem';

/**
 * FileList is files as rows: each with a file icon, its name, a line under it (its size, who added it and when), a tag,
 * a button that saves it and a ⋯ menu, such as the documents of a convention. The whole row opens the file.
 */
const FileList = ({ items }) => (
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
