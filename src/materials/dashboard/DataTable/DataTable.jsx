import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import LetterMark from '@/materials/basics/LetterMark/LetterMark';
import Link from '@/materials/basics/Link/Link';
import Tag from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import Menu from '@/materials/components/Menu/Menu';

// Whether a row has a ⋯ menu: actions, at least one.
const hasItemActions = (item) => (item.actions ?? []).length > 0;

// The contents of a title cell: the icon, face or short name, the name as the row's link, and the lines under it.
const DataTableTitle = ({
	// The title cell of a row.
	cell,
}) => {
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
				{cell.summaryHighlight && <span className="data-table-highlight">{cell.summaryHighlight}</span>}
			</span>
		</span>
	);
};

// The contents of one cell, by its kind.
const DataTableCellContent = ({
	// One cell of a row, of any kind.
	cell,
}) => {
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
};

// One row: a cell per column, the cell of the ⋯ menu and the cell of the icon at its end. A row without a title cell
// stacks its cells on a phone.
const DataTableRow = ({
	// The row's record.
	item,
	// The table's columns, in order.
	columns,
	// Whether any row of the table has a ⋯ menu, so every row keeps a cell for it.
	hasActions,
	// The icon at the end of a row that links, the table's trailingIcon. Defaults to none: no cell for it.
	trailingIcon,
	// Whether this is the summary row above the others. Defaults to false.
	isSummary = false,
}) => {
	const titleCell = item.cells.find((cell) => cell?.kind === 'title');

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
const getNextSort = (sort, column) => {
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

// The line under the table: which rows show of how many, and ‹ and › to the page before and after, each off at its end.
const DataTablePager = ({
	// The pages of the table.
	pages,
	// How many rows all pages hold together.
	total,
}) => {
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

/**
 * DataTable is a list of records as a table: a header row, then one row per item, each cell one kind of data (a title,
 * text, a tag or a few, or a person); a title cell links the whole row. Below the tablet width the header row and
 * the detail columns hide, the title shows its summary lines, and a row without a title stacks its cells.
 * Each kind draws existing components (a title Interactive, Icon, Avatar and LetterMark; a text with an address
 * Link; a tag Tag; a person Avatar), so DataTable only places them and a kind looks the same in every
 * table. A consumer can set --data-table-frame (none) for a table without the line around it, and
 * --data-table-cell-padding for the room on every side of each row's cells at every width; not set, the line shows and
 * a cell has 12 px around it, 16 at its sides from the tablet up.
 * A page may also let its headings sort the rows (a chevron marks the column and its direction), put a row such as an
 * average above them on the colour of a card, end every row that leads somewhere in an icon such as a chevron, and show
 * the rows a page at a time, with which rows show on the left under the table and ‹ and › on the right; it sorts the
 * rows itself.
 */
const DataTable = ({
	columns,
	items,
	summaryRow,
	sort,
	onSortChange,
	pages,
	trailingIcon,
	phoneLook = 'lines',
}) => {
	const hasActions = items.some(hasItemActions);
	// The cells the columns do not count: the ⋯ menu's and the icon's at the end of a row.
	const extraCellCount = Number(hasActions) + Number(Boolean(trailingIcon));
	const visibleItems = pages ? items.slice((pages.page - 1) * pages.pageSize, pages.page * pages.pageSize) : items;

	return (
		<table className={classNames('data-table', phoneLook === 'cards' && 'is-cards')}>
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
			<tbody className="data-table-body">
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
