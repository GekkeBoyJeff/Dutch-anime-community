'use client';

// Roster is the roster of a con: per day its blocks of 2 hours as cards with the people who stand there. A con's
// "Rooster", "Mijn blokken" and the con day on "Start" show it. It runs in the browser ('use client') because the
// switch on a phone changes the day that shows.

import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import type { ColumnSpan } from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import PersonChip from '@/materials/dashboard/PersonChip/PersonChip';
import type { PersonChipVariant } from '@/materials/dashboard/PersonChip/PersonChip';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Checkbox from '@/materials/forms/Checkbox/Checkbox';

// One person in a block, as a chip.
export type RosterPerson = {
	// Their name, or "Jij" for you.
	name: string;
	// How the chip looks: 'me' (gold), 'name' (no account), 'new' (just planned in, green). Defaults to 'default'.
	variant?: PersonChipVariant;
	// Their Discord photo. Defaults to none: Amelia shows.
	avatarUrl?: string;
};

// One block of 2 hours on a day of a con.
export type RosterBlock = {
	// Unique within the roster.
	id: string;
	// The time of the block ("10:00 – 12:00").
	time: string;
	// Who stands there, you first.
	people: RosterPerson[];
	// You stand there: the block is gold. Defaults to false.
	isMine?: boolean;
	// How many people it is short of the minimum: a gap, red with "1 tekort". Defaults to 0.
	shortBy?: number;
	// The block is going on now (a dark ring and "Nu") or is over (grey, "Geweest"). Defaults to neither.
	period?: 'now' | 'past';
	// The block is the one worked on beside the roster, such as the gap being filled: a purple ring. Defaults to false.
	isSelected?: boolean;
	// The roster is fixed for this block: a lock instead of a tick box. Defaults to false.
	isLocked?: boolean;
	// Whether you picked it, for a roster you pick blocks in ("Mijn blokken"). Without onCheckedChange there is no box.
	isChecked?: boolean;
	// Called when you tick or untick the block. Defaults to none: no tick box.
	onCheckedChange?: (checked: boolean) => void;
	// Shows the dashed "Inplannen" chip at the end of the people, and is called by it. Defaults to none: no chip.
	onAdd?: () => void;
};

// One day of the con, as a column of blocks.
export type RosterDay = {
	// The day in full above its column ("Zaterdag 21 november"). Empty for no heading, when the page already says
	// which day it is.
	title: string;
	// The day's opening hours and number of blocks ("10:00 – 18:00 · 4 blokken").
	sub?: string;
	// The day in the switch on a phone ("Zaterdag").
	label: string;
	// The blocks of the day, in time order.
	blocks: RosterBlock[];
};

export type RosterProps = {
	// The days, each a column on a tablet and a computer. On a phone one day shows at a time, with a switch above.
	items: RosterDay[];
	// How a day's blocks stand: under each other ('stack'), or side by side ('row': two to a line on a tablet, all on
	// one line on a computer), for one day across the width such as today's roster on "Start". Defaults to 'stack'.
	blockLayout?: 'stack' | 'row';
	// Extra classes on the root element.
	className?: string;
};

// Your own blocks are gold, a gap (fewer than the minimum) is red, the block going on now has a dark ring and one that
// is over is grey. On a phone it shows one day at a time, hour by hour.
const Roster = ({
	items,
	blockLayout = 'stack',
	className,
}: RosterProps) => {
	const [dayIndex, setDayIndex] = useState(0);
	// One day fills the width; two are halves; three or more are thirds and wrap.
	let span: ColumnSpan = 4;

	if (items.length === 1) {
		span = 12;
	} else if (items.length === 2) {
		span = 6;
	}

	return (
		<div className={classNames('roster', `is-${blockLayout}`, className)}>
			{items.length > 1 && (
				<SegmentedControl
					items={items.map((day) => ({
						value: day.label,
						label: day.label,
					}))}
					value={items[dayIndex]?.label ?? ''}
					ariaLabel="Dag"
					onValueChange={(label) => setDayIndex(items.findIndex((day) => day.label === label))}
				/>
			)}

			<Columns>
				{items.map((day, index) => (
					<Column
						key={day.title}
						span={{
							default: 12,
							tablet: items.length === 1 ? 12 : 6,
							desktop: span,
						}}
						className={index !== dayIndex ? 'is-hidden' : undefined}
					>
						{day.title && (
							<p className="roster-day-head">
								<Title
									value={day.title}
									size={4}
									element="span"
								/>
								{day.sub && <span className="body is-caption">{day.sub}</span>}
							</p>
						)}

						{day.blocks.map((block) => {
							const shortBy = block.shortBy ?? 0;
							const blockClass = classNames(
								'roster-block',
								block.isMine && 'is-mine',
								shortBy > 0 && 'is-gap',
								block.period === 'now' && 'is-now',
								block.period === 'past' && 'is-past',
								block.isSelected && 'is-selected',
							);
							return (
								<div
									key={block.id}
									className={blockClass}
								>
									<span className="roster-block-head">
										<span className="roster-block-time">{block.time}</span>
										{block.period === 'now' && (
											<Tag
												value="Nu"
												tone="dark"
												isPill
											/>
										)}
										<span className="roster-block-space" />
										{block.period === 'past' && <span className="body is-caption">Geweest</span>}
										{block.period !== 'past' && shortBy > 0 && (
											<Tag
												value={`${shortBy} tekort`}
												tone="red"
												isPill
											/>
										)}
										{block.period !== 'past' && shortBy === 0 && (
											<span
												className="roster-block-count"
												aria-label={`${block.people.length} op de stand`}
											>
												<Icon name="users" />
												{block.people.length}
											</span>
										)}
										{block.isLocked && <Icon name="lock" />}
										{!block.isLocked && block.onCheckedChange && (
											<Checkbox
												checked={block.isChecked}
												ariaLabel={`${block.time} kiezen`}
												onCheckedChange={block.onCheckedChange}
											/>
										)}
									</span>
									<span className="roster-block-people">
										{block.people.map((person, personIndex) => (
											// A block that is over fades everyone but you, so you still find yourself.
											<PersonChip
												key={`${person.name}-${personIndex}`}
												{...person}
												variant={block.period === 'past' && person.variant !== 'me' ? 'past' : person.variant}
											/>
										))}
										{block.people.length === 0 && !block.onAdd && <span className="body is-small">Nog niemand</span>}
										{block.onAdd && (
											<Button
												variant="dashed"
												size="small"
												icon="plus"
												iconPosition="start"
												value="Inplannen"
												onClick={block.onAdd}
											/>
										)}
									</span>
								</div>
							);
						})}
					</Column>
				))}
			</Columns>
		</div>
	);
};

export default Roster;
