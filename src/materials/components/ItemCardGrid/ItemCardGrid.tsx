'use client';

// ItemCardGrid is a grid of cards with optional category filters, a search box, a sort dropdown and page numbers. The
// filtering, sorting and paging all happen in the browser on the `items` you pass in.

// 'use client' makes this component also run in the browser: the chosen category, search, sort and page are React state.
import { useMemo, useState } from 'react';

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { MediaProps } from '@/materials/basics/Media/Media';
import Pill from '@/materials/basics/Pill/Pill';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EventCard from '@/materials/components/EventCard/EventCard';
import Pagination from '@/materials/components/Pagination/Pagination';
import PostCard from '@/materials/components/PostCard/PostCard';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

// One card in the grid. Which fields show depends on the grid's `variant`.
export type CardGridItem = {
	// A unique key for the card in the list.
	id: string;
	// The card's heading. The search and the title sort also use it.
	title: string;
	// Where the card leads. The whole card is the link.
	url?: string;
	// A short text: an excerpt, a summary or a description.
	text?: string;
	// The picture at the top.
	media?: MediaProps;
	// The category, matched against the filter buttons.
	category?: string;
	// The start date as an ISO string (e.g. '2026-05-02'), used by the date sort.
	startDate?: string;
	// Where it happens (event cards).
	location?: string;
	// A status tag such as 'Sold out' or 'Free' (event cards).
	status?: string;
	// The label above the title of an article card. Not read yet: an article card always says "Nieuws".
	tag?: string;
	// An icon before the text (link cards).
	icon?: IconName;
	// A short call to action before the arrow (link cards).
	actionLabel?: string;
};

// One filter button above the grid.
export type FilterOption = {
	// The text on the button.
	label: string;
	// The category it shows, matched against `CardGridItem.category`.
	value: string;
	// How many items have this category, shown on the button.
	count?: number;
};

// The ways the grid can be sorted.
export type SortValue = 'recent' | 'oldest' | 'title';

// One choice in the sort dropdown.
export type SortOption = {
	// The text of the choice in the dropdown.
	label: string;
	// How the grid sorts when this choice is picked.
	value: SortValue;
};

export type ItemCardGridProps = {
	// The cards. Defaults to [].
	items?: CardGridItem[];
	// Which card each item renders as. Defaults to 'article'.
	variant?: 'article' | 'event' | 'link';
	// The category filter buttons above the grid. Defaults to none.
	filters?: FilterOption[];
	// Shows a search box that matches the title and text. Defaults to false.
	isSearchable?: boolean;
	// The choices in the sort dropdown; the first one is selected at the start. Defaults to none.
	sortOptions?: SortOption[];
	// How many cards sit side by side on a wide screen. Defaults to 3.
	columns?: 1 | 2 | 3 | 4;
	// How many cards show per page. Leave it out (or 0) to show all of them.
	pageSize?: number;
	// The text shown when the filters or the search leave nothing. Defaults to 'Nothing matches your filters yet.'.
	emptyMessage?: string;
	// The text on the "all categories" button. Defaults to 'All'.
	allLabel?: string;
	// The placeholder and screen-reader name of the search box. Defaults to 'Search'.
	searchLabel?: string;
	// The label before the sort dropdown. Defaults to 'Sort by'.
	sortLabel?: string;
};

// How many of the twelve grid columns one card takes, per breakpoint, for each `columns` setting.
const CARD_SPAN = {
	1: { default: 12 },
	2: {
		default: 12,
		tablet: 6,
	},
	3: {
		default: 12,
		tablet: 6,
		desktop: 4,
	},
	4: {
		default: 12,
		tablet: 6,
		desktop: 3,
	},
} as const;

// "2 mei" for an event card's date.
const DAY_MONTH = new Intl.DateTimeFormat('nl-NL', {
	day: 'numeric',
	month: 'long',
});

// The time of an item's start date, or NaN when it has none.
const startTime = (item: CardGridItem): number => (item.startDate ? new Date(item.startDate).getTime() : Number.NaN);

// Sorts a copy of the items. Items without a date go to the end of a date sort.
const sortItems = (items: CardGridItem[], sort: SortValue): CardGridItem[] => {
	if (sort === 'title') {
		return [...items].sort((a, b) => a.title.localeCompare(b.title));
	}

	const direction = sort === 'oldest' ? 1 : -1;

	return [...items].sort((a, b) => {
		const aTime = startTime(a);
		const bTime = startTime(b);

		if (Number.isNaN(aTime)) {
			return 1;
		}
		if (Number.isNaN(bTime)) {
			return -1;
		}

		return (aTime - bTime) * direction;
	});
};

// Whether an item fits the chosen category and the search text.
const isMatchingItem = (item: CardGridItem, category: string | null, search: string): boolean => {
	if (category && item.category !== category) {
		return false;
	}
	if (!search) {
		return true;
	}

	const isInTitle = item.title.toLowerCase().includes(search);
	const isInText = item.text?.toLowerCase().includes(search) ?? false;

	return isInTitle || isInText;
};

// Renders one item as the card its variant asks for: an EventCard, a link Card, or a PostCard for an article.
const renderCard = (item: CardGridItem, variant: ItemCardGridProps['variant']) => {
	if (variant === 'event') {
		return (
			<EventCard
				title={item.title}
				dateLabel={item.startDate ? DAY_MONTH.format(new Date(item.startDate)) : undefined}
				text={item.text}
				placeLabel={item.location}
				tag={item.status}
				media={item.media}
				url={item.url}
			/>
		);
	}

	if (variant === 'link') {
		return (
			<Card
				url={item.url}
				linkLabel={item.title}
				className="item-card-grid-link-card"
			>
				{item.icon && (
					<span className="item-card-grid-link-card-icon" aria-hidden="true">
						<Icon name={item.icon} />
					</span>
				)}

				<div className="item-card-grid-link-card-body">
					<Title
						element="h3"
						size={4}
						value={item.title}
					/>
					{item.text && <Content size="small" value={item.text} />}
					{item.actionLabel && (
						<Content
							element="span"
							className="item-card-grid-link-card-cta"
							value={item.actionLabel}
						/>
					)}
				</div>

				<span className="item-card-grid-link-card-arrow" aria-hidden="true" />
			</Card>
		);
	}

	return (
		<PostCard
			title={item.title}
			label="Nieuws"
			media={item.media}
			url={item.url}
		/>
	);
};

const ItemCardGrid = ({
	items = [],
	variant = 'article',
	filters = [],
	isSearchable = false,
	sortOptions = [],
	columns = 3,
	pageSize = 0,
	emptyMessage = 'Nothing matches your filters yet.',
	allLabel = 'All',
	searchLabel = 'Search',
	sortLabel = 'Sort by',
}: ItemCardGridProps) => {
	const [activeCategory, setActiveCategory] = useState<string | null>(null);
	const [query, setQuery] = useState('');
	const [sort, setSort] = useState<SortValue | null>(sortOptions[0]?.value ?? null);
	const [page, setPage] = useState(1);

	// useMemo keeps the filtered list until the items, category, search or sort change, instead of filtering on every
	// render.
	const filtered = useMemo(() => {
		const search = query.trim().toLowerCase();
		const matching = items.filter((item) => isMatchingItem(item, activeCategory, search));

		return sort ? sortItems(matching, sort) : matching;
	}, [items, activeCategory, query, sort]);

	const isPaged = pageSize > 0;
	const pageCount = isPaged ? Math.max(1, Math.ceil(filtered.length / pageSize)) : 1;
	const currentPage = Math.min(page, pageCount);
	const pageStart = (currentPage - 1) * pageSize;
	const visible = isPaged ? filtered.slice(pageStart, pageStart + pageSize) : filtered;

	const hasControls = filters.length > 0 || isSearchable || sortOptions.length > 0;
	const selectOptions = sortOptions.map((option) => ({
		value: option.value,
		label: option.label,
	}));

	// Every change to what is shown starts again on page 1.
	const pickCategory = (value: string | null) => {
		setActiveCategory(value);
		setPage(1);
	};

	const changeQuery = (value: string) => {
		setQuery(value);
		setPage(1);
	};

	const handlePickSort = (value: string | string[] | null) => {
		setSort(value as SortValue);
		setPage(1);
	};

	return (
		<div className="item-card-grid">
			{hasControls && (
				<div className="item-card-grid-controls">
					{filters.length > 0 && (
						<div
							className="item-card-grid-filters"
							role="group"
							aria-label="Filteren op categorie"
						>
							<Pill
								value={allLabel}
								isActive={activeCategory === null}
								onClick={() => pickCategory(null)}
							/>

							{filters.map((category) => (
								<Pill
									key={category.value}
									value={category.label}
									count={category.count}
									isActive={activeCategory === category.value}
									onClick={() => pickCategory(category.value)}
								/>
							))}
						</div>
					)}

					<div className="item-card-grid-tools">
						{isSearchable && (
							<div className="item-card-grid-search">
								<TextInput
									type="search"
									icon="search"
									aria-label={searchLabel}
									placeholder={searchLabel}
									value={query}
									onChange={(event) => changeQuery(event.target.value)}
								/>
							</div>
						)}

						{sortOptions.length > 0 && (
							<div className="item-card-grid-sort">
								<span className="item-card-grid-sort-label">{sortLabel}</span>
								<Select
									isNative
									ariaLabel={sortLabel}
									value={sort ?? ''}
									onValueChange={handlePickSort}
									options={selectOptions}
								/>
							</div>
						)}
					</div>
				</div>
			)}

			{visible.length > 0 ? (
				<Columns className="item-card-grid-cards">
					{visible.map((item) => (
						<Column key={item.id} span={CARD_SPAN[columns]}>
							{renderCard(item, variant)}
						</Column>
					))}
				</Columns>
			) : (
				<Content
					element="p"
					size="small"
					className="item-card-grid-empty"
					value={emptyMessage}
				/>
			)}

			<Pagination
				className="item-card-grid-pagination"
				page={currentPage}
				totalPages={pageCount}
				onPageChange={(change) => setPage(change.page)}
			/>
		</div>
	);
};

export default ItemCardGrid;
