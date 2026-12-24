import type { IconName } from '@/materials/basics/Icon/Icon';
import ListItem from '@/materials/components/ListItem/ListItem';
import type { PageEditorPanelKey } from '@/modules/content/hooks/usePageEditorChoice';

// A row in the left column that opens a panel of the page itself.
type PageEditorMoreRow = {
	panel: PageEditorPanelKey;
	icon: IconName;
	value: string;
	text: string;
};

// "Pagina", "Versies" and "Wijzigingen" under the blocks, each with the line that says what it holds now. On a computer
// the gear opens "Pagina" and "Versies", so only "Wijzigingen" shows there.
export const buildMoreRows = (liveSince: string | undefined, changesLine: string, isBelowDesktop: boolean): PageEditorMoreRow[] => {
	const changesRow: PageEditorMoreRow = {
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

type PageEditorMoreRowsProps = {
	// The rows, in order.
	items: PageEditorMoreRow[];
	// Called with the panel of the row that is pressed.
	onOpen: (panel: PageEditorPanelKey) => void;
};

/**
 * The rows under the blocks that open the page itself, its versions or its changes.
 */
const PageEditorMoreRows = ({
	items,
	onOpen,
}: PageEditorMoreRowsProps) => {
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
