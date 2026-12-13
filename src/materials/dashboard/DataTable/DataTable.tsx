// DataTable is a list of records as a table: a header row, then one row per item, each cell one kind of data (a title,
// text, a tag or a few, a person or faces); a title cell links the whole row. Below the tablet width the header row and
// the detail columns hide, the title shows its summary lines, and a row without a title stacks its cells.
// Each kind draws existing components (a title Interactive, Icon, Avatar and LetterMark; a text with an address
// Link; a tag Tag; a person and faces Avatar), so DataTable only places them and a kind looks the same in every
// table. A consumer can set --data-table-frame (none) for a table without the line around it, and
// --data-table-cell-padding for the room on every side of each row's cells at every width; not set, the line shows and
// a cell has 12 px around it, 16 at its sides from the tablet up.
// A page may also let its headings sort the rows (a chevron marks the column and its direction), put a row such as an
// average above them on the colour of a card, end every row that leads somewhere in an icon such as a chevron, and show
// the rows a page at a time, with which rows show on the left under the table and ‹ and › on the right; it sorts the
// rows itself.

import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import LetterMark from '@/materials/basics/LetterMark/LetterMark';
import type { LetterMarkProps } from '@/materials/basics/LetterMark/LetterMark';
import Link from '@/materials/basics/Link/Link';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagProps, TagTone } from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';

// One column of the table.
export type DataTableColumn = {
	// The text in the header row: 'Naam'.
	heading: string;
	// Hidden below the tablet width, where the name's summary line stands in for it. Defaults to false.
	isDetail?: boolean;
	// Keeps the text on one line, such as a date with a time. Defaults to false.
	isNowrap?: boolean;
};

// A line in the text colour with a note after it in the secondary colour.
type DataTableHighlight = {
	// What matters most: 'Zomer 2027 · 12 – 13 juni'.
	value: string;
	// What follows it, quieter: '9 edities'. Defaults to none.
	note?: string;
};

// The name of the item, as a link: the whole row opens it.
type DataTableTitleCell = {
	kind: 'title';
	// The name: 'Contact'.
	value: string;
	// Where the row leads. Defaults to none: the name is plain text, as in the summary row.
	url?: string;
	// A line under the name: '@name_surname'. Defaults to none.
	sub?: string;
	// The line under the name below the tablet width, in place of the sub, standing in for the detail columns:
	// 'Nieuws · 3 dec'. Defaults to none.
	summary?: string;
	// A second line under the summary below the tablet width, in the text colour, for what matters most in the row:
	// 'Zomer 2027 · 12 – 13 juni', with its note after it in the secondary colour: '9 edities'. Defaults to none.
	summaryHighlight?: DataTableHighlight;
	// An icon in a square before the name, from the tablet width up. Defaults to none.
	icon?: IconName;
	// A face before the name. Defaults to none.
	avatar?: AvatarProps;
	// For something without a picture, such as a con: its short name ('DCC') in a square of its colour before the name;
	// the table sets its size. Defaults to none.
	letterMark?: LetterMarkProps;
};

// A line of text: a date, a count, a reason, or an address that opens, such as an e-mail address.
type DataTableTextCell = {
	kind: 'text';
	// The text: '3 dec 2026'.
	value: string;
	// Where the text leads, such as 'mailto:' and an e-mail address: the text is then a text link of its own, above the
	// row's link. Defaults to none.
	url?: string;
	// The colour of the text: quiet is the secondary colour, for what matters less ('Twee weken geleden'). Defaults
	// to the text colour.
	tone?: 'quiet';
	// A line under the text in the secondary colour: 'sinds 2023' under '9 edities'. Defaults to none.
	sub?: string;
};

// A status or a rank as a Tag pill.
type DataTableTagCell = {
	kind: 'tag';
	// The words on the tag: 'Live'.
	value: string;
	// The colour of the tag (see Tag). Defaults to default.
	tone?: TagTone;
};

// A few tags side by side, such as what DAC does at a con: 'Stand' and 'Events'.
type DataTableTagsCell = {
	kind: 'tags';
	// The tags, in order; each its words, its colour and its icon (see Tag).
	items: TagProps[];
};

// One person: their face and their name.
type DataTablePersonCell = {
	kind: 'person';
	// The name: 'Name Surname'.
	name: string;
	// Their face (see Avatar).
	avatar: AvatarProps;
};

// A few faces side by side, such as who was in a ticket.
type DataTableFacesCell = {
	kind: 'faces';
	// The faces, in order; each with its name as `alt`, since no name stands beside it.
	items: AvatarProps[];
};

// One cell, as data: what kind it is decides how it looks, the same on every page.
type DataTableCell = DataTableTitleCell | DataTableTextCell | DataTableTagCell | DataTableTagsCell | DataTablePersonCell | DataTableFacesCell;

// One row of the table.
export type DataTableItem = {
	// A key that stays the same for this item.
	id: string | number;
	// The cells, one per column in the same order; undefined leaves that cell empty.
	cells: (DataTableCell | undefined)[];
	// The ⋯ menu at the end of the row ('Verwijderen'). Defaults to none.
	actions?: MenuItem[];
};

// Which column the rows are sorted by, and which way: ascending is A to Z, the lowest number or the earliest date first.
export type DataTableSort = {
	// The column's place in `columns`, from 0.
	column: number;
	direction: 'ascending' | 'descending';
};

// The rows split over pages: which page shows, and the line under the table that says which rows these are.
type DataTablePages = {
	// The page that shows, from 1.
	page: number;
	// How many rows one page holds.
	pageSize: number;
	// What the rows are, in the plural, for the line under the table: 'edities' in "1 – 9 van 9 edities".
	itemName: string;
	// Called with the page to show, when ‹ or › is pressed.
	onPageChange: (page: number) => void;
};

export type DataTableProps = {
	// The columns, in order.
	columns: DataTableColumn[];
	// The rows, in order; with `pages`, all of them, of which the table shows one page.
	items: DataTableItem[];
	// A row above the rows that is never sorted with them, such as an average or a total; its title cell has no url.
	// Defaults to none.
	summaryRow?: DataTableItem;
	// The column the rows are sorted by, marked in its heading; the page sorts `items` itself. Defaults to none.
	sort?: DataTableSort;
	// Makes every heading a button that sorts by its column, and is called with the new sort: the same column turns the
	// other way, another column starts ascending. Defaults to none: the headings are plain text.
	onSortChange?: (sort: DataTableSort) => void;
	// Shows the rows a page at a time, with the line "1 – 10 van 23 edities" and ‹ and › under the table; the summary row
	// stays above every page. Defaults to none: every row shows.
	pages?: DataTablePages;
	// An icon at the end of every row whose title links, such as 'chevron-right', to say that the row opens. Defaults to
	// none.
	trailingIcon?: IconName;
};

// Whether a row has a ⋯ menu: actions, at least one. A type guard (`item is …`), so where it is true TypeScript knows
// the row's actions are there.
const hasItemActions = (item: DataTableItem): item is DataTableItem & { actions: MenuItem[] } => (item.actions ?? []).length > 0;

type DataTableTitleProps = {
	// The title cell of a row.
	cell: DataTableTitleCell;
};

// The contents of a title cell: the icon, face or short name, the name as the row's link, and the lines under it.
const DataTableTitle = ({ cell }: DataTableTitleProps) => {
	return (
		<span className="data-table-name">
			{cell.icon && (
				<span className="data-table-icon">
					<Icon name={cell.icon} />
				</span>
			)}
			{cell.avatar && (
				<Avatar
					src={cell.avatar.src}
					name={cell.avatar.name}
					alt={cell.avatar.alt}
					size={40}
				/>
			)}
			{cell.letterMark && (
				<LetterMark
					{...cell.letterMark}
					size={40}
				/>
			)}
			<span className="data-table-text">
				{cell.url && (
					<Interactive
						url={cell.url}
						value={cell.value}
					/>
				)}
				{!cell.url && <span className="data-table-label">{cell.value}</span>}
				{cell.sub && <span className={classNames('data-table-sub', cell.summary && 'is-hidden')}>{cell.sub}</span>}
				{cell.summary && <span className="data-table-summary">{cell.summary}</span>}
				{cell.summaryHighlight && (
					<span className="data-table-highlight">
						{cell.summaryHighlight.value}
						{cell.summaryHighlight.note && (
							<span className="data-table-note">{` · ${cell.summaryHighlight.note}`}</span>
						)}
					</span>
				)}
			</span>
		</span>
	);
};

type DataTableCellContentProps = {
	// One cell of a row, of any kind.
	cell: DataTableCell;
};

// The contents of one cell, by its kind.
const DataTableCellContent = ({ cell }: DataTableCellContentProps) => {
	if (cell.kind === 'title') {
		return <DataTableTitle cell={cell} />;
	}

	if (cell.kind === 'text' && cell.url) {
		return (
			<Link
				value={cell.value}
				url={cell.url}
			/>
		);
	}

	if (cell.kind === 'text' && cell.sub) {
		return (
			<span className="data-table-lines">
				{cell.value}
				<span className="data-table-lines-sub">{cell.sub}</span>
			</span>
		);
	}

	if (cell.kind === 'text') {
		return cell.value;
	}

	if (cell.kind === 'tag') {
		return (
			<Tag
				value={cell.value}
				tone={cell.tone}
				isPill
			/>
		);
	}

	if (cell.kind === 'tags') {
		return (
			<span className="data-table-tags">
				{cell.items.map((tag) => (
					<Tag
						key={tag.value}
						value={tag.value}
						tone={tag.tone}
						icon={tag.icon}
						isPill
					/>
				))}
			</span>
		);
	}

	if (cell.kind === 'person') {
		return (
			<span className="data-table-person">
				<Avatar
					src={cell.avatar.src}
					name={cell.avatar.name}
					alt={cell.avatar.alt}
					size={32}
				/>
				{cell.name}
			</span>
		);
	}

	if (cell.kind === 'faces') {
		return (
			<span className="data-table-faces">
				{cell.items.map((face, index) => (
					<Avatar
						key={`${face.alt ?? ''}-${index}`}
						src={face.src}
						name={face.name}
						alt={face.alt}
						size={32}
					/>
				))}
			</span>
		);
	}
};

type DataTableRowProps = {
	// The row's record.
	item: DataTableItem;
	// The table's columns, in order.
	columns: DataTableColumn[];
	// Whether any row of the table has a ⋯ menu, so every row keeps a cell for it.
	hasActions: boolean;
	// The table's icon at the end of a row that links (see DataTableProps). Defaults to none: no cell for it.
	trailingIcon?: IconName;
	// Whether this is the summary row above the others. Defaults to false.
	isSummary?: boolean;
};

// One row: a cell per column, the cell of the ⋯ menu and the cell of the icon at its end. A row without a title cell
// stacks its cells on a phone.
const DataTableRow = ({
	item,
	columns,
	hasActions,
	trailingIcon,
	isSummary = false,
}: DataTableRowProps) => {
	const titleCell = item.cells.find((cell): cell is DataTableTitleCell => cell?.kind === 'title');

	return (
		<tr className={classNames('data-table-row', !titleCell && 'is-stacked', isSummary && 'is-summary')}>
			{columns.map((column, place) => {
				const cell = item.cells[place];

				return (
					<td
						key={column.heading}
						className={classNames(
							'data-table-cell',
							cell?.kind === 'title' && 'is-title',
							column.isDetail && 'is-hidden',
							column.isNowrap && 'is-nowrap',
							cell?.kind === 'text' && cell.tone === 'quiet' && 'is-quiet',
						)}
					>
						{cell && <DataTableCellContent cell={cell} />}
					</td>
				);
			})}
			{hasActions && (
				<td className="data-table-cell is-actions">
					{hasItemActions(item) && (
						<Menu
							triggerLabel={titleCell && `Meer acties voor ${titleCell.value}`}
							items={item.actions}
						/>
					)}
				</td>
			)}
			{trailingIcon && (
				<td className="data-table-cell is-trail">
					{titleCell?.url && <Icon name={trailingIcon} />}
				</td>
			)}
		</tr>
	);
};

// The sort after a heading is pressed: the column it is sorted by turns the other way, another column starts ascending.
const getNextSort = (sort: DataTableSort | undefined, column: number): DataTableSort => {
	if (sort?.column === column && sort.direction === 'ascending') {
		return {
			column,
			direction: 'descending',
		};
	}

	return {
		column,
		direction: 'ascending',
	};
};

type DataTablePagerProps = {
	// The pages of the table.
	pages: DataTablePages;
	// How many rows all pages hold together.
	total: number;
};

// The line under the table: which rows show of how many, and ‹ and › to the page before and after, each off at its end.
const DataTablePager = ({
	pages,
	total,
}: DataTablePagerProps) => {
	const first = (pages.page - 1) * pages.pageSize + 1;
	const last = Math.min(pages.page * pages.pageSize, total);

	return (
		<div className="data-table-pager">
			<span
				className="data-table-range"
				// A screen reader says which rows show after ‹ or ›, as the rows change without a new page.
				aria-live="polite"
			>
				{`${first} – ${last} van ${total} ${pages.itemName}`}
			</span>
			<Button
				variant="outline"
				size="compact"
				icon="chevron-left"
				ariaLabel="Vorige pagina"
				disabled={pages.page <= 1}
				onClick={() => pages.onPageChange(pages.page - 1)}
			/>
			<Button
				variant="outline"
				size="compact"
				icon="chevron-right"
				ariaLabel="Volgende pagina"
				disabled={last >= total}
				onClick={() => pages.onPageChange(pages.page + 1)}
			/>
		</div>
	);
};

const DataTable = ({
	columns,
	items,
	summaryRow,
	sort,
	onSortChange,
	pages,
	trailingIcon,
}: DataTableProps) => {
	const hasActions = items.some(hasItemActions);
	// The cells the columns do not count: the ⋯ menu's and the icon's at the end of a row.
	const extraCellCount = Number(hasActions) + Number(Boolean(trailingIcon));
	const visibleItems = pages ? items.slice((pages.page - 1) * pages.pageSize, pages.page * pages.pageSize) : items;

	return (
		<table className="data-table">
			<thead className="data-table-head">
				<tr>
					{columns.map((column, place) => {
						const direction = sort?.column === place ? sort.direction : undefined;

						return (
							<th
								key={column.heading}
								scope="col"
								className="data-table-heading"
								aria-sort={direction}
							>
								{onSortChange && (
									<Interactive onClick={() => onSortChange(getNextSort(sort, place))}>
										{column.heading}
										{direction && <Icon name={direction === 'ascending' ? 'chevron-up' : 'chevron-down'} />}
									</Interactive>
								)}
								{!onSortChange && column.heading}
							</th>
						);
					})}
					{hasActions && (
						<th
							scope="col"
							className="data-table-heading"
						>
							<VisuallyHidden value="Acties" />
						</th>
					)}
					{trailingIcon && (
						<td
							className="data-table-heading"
							aria-hidden="true"
						/>
					)}
				</tr>
			</thead>
			<tbody>
				{summaryRow && (
					<DataTableRow
						item={summaryRow}
						columns={columns}
						hasActions={hasActions}
						trailingIcon={trailingIcon}
						isSummary
					/>
				)}
				{visibleItems.map((item) => (
					<DataTableRow
						key={item.id}
						item={item}
						columns={columns}
						hasActions={hasActions}
						trailingIcon={trailingIcon}
					/>
				))}
			</tbody>
			{pages && (
				<tfoot>
					<tr>
						<td
							colSpan={columns.length + extraCellCount}
							className="data-table-foot"
						>
							<DataTablePager
								pages={pages}
								total={items.length}
							/>
						</td>
					</tr>
				</tfoot>
			)}
		</table>
	);
};

export default DataTable;
