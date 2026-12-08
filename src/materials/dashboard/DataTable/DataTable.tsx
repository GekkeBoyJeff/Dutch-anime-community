// DataTable is a list of records as a table: a header row, then one row per item, each cell one kind of data (a title,
// text, a tag, a person or faces); a title cell links the whole row. Below the tablet width the header row and the
// detail columns hide, the title shows its summary line, and a row without a title stacks its cells.
// Each kind draws existing components (a title Interactive, Icon and Avatar; a tag Tag; a person and faces Avatar), so
// DataTable only places them and a kind looks the same in every table.

import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import type { TagTone } from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';

// One column of the table.
type DataTableColumn = {
	// The text in the header row: 'Naam'.
	heading: string;
	// Hidden below the tablet width, where the name's summary line stands in for it. Defaults to false.
	isDetail?: boolean;
	// Keeps the text on one line, such as a date with a time. Defaults to false.
	isNowrap?: boolean;
};

// The name of the item, as a link: the whole row opens it.
type DataTableTitleCell = {
	kind: 'title';
	// The name: 'Contact'.
	value: string;
	// Where the row leads.
	url: string;
	// A line under the name: '@name_surname'. Defaults to none.
	sub?: string;
	// The line under the name below the tablet width, in place of the sub, standing in for the detail columns:
	// 'Nieuws · 3 dec'. Defaults to none.
	summary?: string;
	// An icon in a square before the name, from the tablet width up. Defaults to none.
	icon?: IconName;
	// A face before the name. Defaults to none.
	avatar?: AvatarProps;
};

// A line of text: a date, a count, a reason.
type DataTableTextCell = {
	kind: 'text';
	// The text: '3 dec 2026'.
	value: string;
	// The colour of the text: quiet is the secondary colour, for what matters less ('Twee weken geleden'). Defaults
	// to the text colour.
	tone?: 'quiet';
};

// A status or a rank as a Tag pill.
type DataTableTagCell = {
	kind: 'tag';
	// The words on the tag: 'Live'.
	value: string;
	// The colour of the tag (see Tag). Defaults to default.
	tone?: TagTone;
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
type DataTableCell = DataTableTitleCell | DataTableTextCell | DataTableTagCell | DataTablePersonCell | DataTableFacesCell;

// One row of the table.
export type DataTableItem = {
	// A key that stays the same for this item.
	id: string | number;
	// The cells, one per column in the same order; undefined leaves that cell empty.
	cells: (DataTableCell | undefined)[];
	// The ⋯ menu at the end of the row ('Verwijderen'). Defaults to none.
	actions?: MenuItem[];
};

export type DataTableProps = {
	// The columns, in order.
	columns: DataTableColumn[];
	// The rows, in order.
	items: DataTableItem[];
};

// Whether a row has a ⋯ menu: actions, at least one. A type guard (`item is …`), so where it is true TypeScript knows
// the row's actions are there.
const hasItemActions = (item: DataTableItem): item is DataTableItem & { actions: MenuItem[] } => (item.actions ?? []).length > 0;

type DataTableTitleProps = {
	// The title cell of a row.
	cell: DataTableTitleCell;
};

// The contents of a title cell: the icon or face, the name as the row's link, and the lines under it.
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
			<span className="data-table-text">
				<Interactive
					url={cell.url}
					value={cell.value}
				/>
				{cell.sub && <span className={classNames('data-table-sub', cell.summary && 'is-hidden')}>{cell.sub}</span>}
				{cell.summary && <span className="data-table-summary">{cell.summary}</span>}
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
};

// One row: a cell per column, and the cell of the ⋯ menu. A row without a title cell stacks its cells on a phone.
const DataTableRow = ({
	item,
	columns,
	hasActions,
}: DataTableRowProps) => {
	const titleCell = item.cells.find((cell): cell is DataTableTitleCell => cell?.kind === 'title');

	return (
		<tr className={classNames('data-table-row', !titleCell && 'is-stacked')}>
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
		</tr>
	);
};

const DataTable = ({
	columns,
	items,
}: DataTableProps) => {
	const hasActions = items.some(hasItemActions);

	return (
		<table className="data-table">
			<thead className="data-table-head">
				<tr>
					{columns.map((column) => (
						<th
							key={column.heading}
							scope="col"
							className="data-table-heading"
						>
							{column.heading}
						</th>
					))}
					{hasActions && (
						<th
							scope="col"
							className="data-table-heading"
						>
							<VisuallyHidden value="Acties" />
						</th>
					)}
				</tr>
			</thead>
			<tbody>
				{items.map((item) => (
					<DataTableRow
						key={item.id}
						item={item}
						columns={columns}
						hasActions={hasActions}
					/>
				))}
			</tbody>
		</table>
	);
};

export default DataTable;
