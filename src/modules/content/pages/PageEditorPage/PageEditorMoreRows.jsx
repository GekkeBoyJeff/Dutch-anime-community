import ListItem from '@/materials/components/ListItem/ListItem';

// "Pagina", "Versies" and "Wijzigingen" under the blocks, each with the line that says what it holds now. On a computer
// the gear opens "Pagina" and "Versies", so only "Wijzigingen" shows there. Each is a row in the left column that opens
// a panel of the page itself.
export const buildMoreRows = (liveSince, changesLine, isBelowDesktop) => {
	const changesRow = {
		panel: 'changes',
		icon: 'edit',
		value: 'Wijzigingen',
		text: changesLine,
	};

	if (!isBelowDesktop) {
		return [changesRow];
	}

	return [
		{
			panel: 'page',
			icon: 'settings',
			value: 'Pagina',
			text: 'Titel, adres, menu, delen',
		},
		{
			panel: 'versions',
			icon: 'history',
			value: 'Versies',
			text: liveSince ?? 'Nog nooit live',
		},
		changesRow,
	];
};

/**
 * The rows under the blocks that open the page itself, its versions or its changes.
 */
const PageEditorMoreRows = ({
	// The rows, in order.
	items,
	// Called with the panel of the row that is pressed.
	onOpen,
}) => {
	return (
		<nav aria-label="De pagina zelf">
			<ul>
				{items.map((row) => (
					<ListItem
						key={row.panel}
						mark={{
							icon: row.icon,
							tone: 'muted',
						}}
						title={row.value}
						sub={row.text}
						trailingIcon="chevron-right"
						onClick={() => onOpen(row.panel)}
					/>
				))}
			</ul>
		</nav>
	);
};

export default PageEditorMoreRows;
