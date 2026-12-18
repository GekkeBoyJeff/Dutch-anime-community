// AnswerBars is the answers to one survey question as rows, each filled as far as its share of the people who answered,
// the most picked in yellow, with its percentage and how many picked it at the end. Each bar is a share of the people
// who answered, so with several choices allowed they add up to more than 100%. A row can carry a note beside its words
// (the follow-up question the answer opens) and a button that shows while the pointer is on it ("Alleen Nee"). A
// survey's results, a con's "Enquête" page and its pdf (through SurveyQuestionChart) and "Wat leden willen" on Start
// show it.

import type { CSSProperties } from 'react';

import { calculatePercent } from '@/lib/calculatePercent';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Tag from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

// A note beside the words of a row, in a small pill: the follow-up question the answer opens ("Waarom niet? · 14"); or
// only its icon, with its words read out, where the same note stands on several rows.
export type AnswerBarNote = {
	value: string;
	// The icon before it. Defaults to none.
	icon?: IconName;
	// Shows only the icon, in the grey of a caption, and reads the words out. Needs an icon. Defaults to false: the pill.
	isIconOnly?: boolean;
};

// One bar: what was picked and how often.
export type AnswerBar = {
	// The option ("Spelletjesmiddag") or the score ("4").
	label: string;
	// A quieter word after the label, such as what the highest score means ("Geweldig"). Defaults to none.
	detail?: string;
	// How many picked it.
	count: number;
	// A note beside the words. Defaults to none.
	note?: AnswerBarNote;
	// A button in the row from the tablet width up, shown while the pointer is on the row or the button has focus
	// ("Alleen Nee"); a phone's row has no room for it. Defaults to none.
	action?: ButtonProps;
};

export type AnswerBarsProps = {
	// The bars, top to bottom.
	items: AnswerBar[];
	// How many answered the question: the 100% of every bar.
	total: number;
	// 'small' for a lower row without the count, under a follow-up question or in a tile. Defaults to 'default'.
	size?: 'default' | 'small';
};

// The most any bar was picked; 0 while nobody answered, so no bar is yellow then.
const findMostPicked = (items: AnswerBar[]): number => {
	let most = 0;

	for (const bar of items) {
		most = Math.max(most, bar.count);
	}

	return most;
};

// The row's fill is its own background, as wide as its share, so the words stay on one surface with it. On a narrow
// row the note goes under the words instead of squeezing them.
const AnswerBars = ({
	items,
	total,
	size = 'default',
}: AnswerBarsProps) => {
	const mostPicked = findMostPicked(items);

	return (
		<ul className={classNames('answer-bars', size === 'small' && 'is-small')}>
			{items.map((bar) => (
				<li
					key={bar.label}
					className={classNames('answer-bars-row', mostPicked > 0 && bar.count === mostPicked && 'is-top', bar.action && 'has-action')}
					style={{ '--answer-bars-share': calculatePercent(bar.count, total) } as CSSProperties}
				>
					<span className="answer-bars-label">
						<span className="answer-bars-words">
							{bar.label}
							{bar.detail && <span className="answer-bars-detail">{bar.detail}</span>}
						</span>
						{bar.note?.isIconOnly && bar.note.icon && (
							<span className="answer-bars-note-icon">
								<Icon name={bar.note.icon} />
								<VisuallyHidden value={bar.note.value} />
							</span>
						)}
						{bar.note && !bar.note.isIconOnly && (
							<Tag
								value={bar.note.value}
								icon={bar.note.icon}
								isPill
							/>
						)}
					</span>
					{bar.action && (
						<span className="answer-bars-action">
							<Button {...bar.action} />
						</span>
					)}
					<span className="answer-bars-percent">{calculatePercent(bar.count, total)}</span>
					<span className="answer-bars-count">{bar.count}</span>
				</li>
			))}
		</ul>
	);
};

export default AnswerBars;
