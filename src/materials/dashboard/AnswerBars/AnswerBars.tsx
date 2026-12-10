// AnswerBars is the answers to one survey question as bars against 100%: the only chart the dashboard shows besides the
// busiest hours. Each bar is the share of the people who answered that picked it, so with several choices allowed they
// add up to more than 100%. A survey's results and a con's "Enquête" page (through QuestionBars), its pdf and "Wat
// leden willen" on Start show it.

import { classNames } from '@/lib/classNames';
import Progress from '@/materials/basics/Progress/Progress';

// One bar: what was picked and how often.
export type AnswerBar = {
	// The option ("Spelletjesmiddag") or the score ("4").
	label: string;
	// How many picked it.
	count: number;
};

export type AnswerBarsProps = {
	// The bars, top to bottom.
	items: AnswerBar[];
	// How many answered the question: the 100% of every bar.
	total: number;
	// Extra classes on the root element.
	className?: string;
};

// The percentage of a count among the answers to a question, rounded ("38%").
export const calculatePercent = (count: number, total: number): string => `${total === 0 ? 0 : Math.round((count / total) * 100)}%`;

const AnswerBars = ({
	items,
	total,
	className,
}: AnswerBarsProps) => {
	return (
		<ul className={classNames('answer-bars', className)}>
			{items.map((bar) => (
				<li
					key={bar.label}
					className="answer-bars-row"
				>
					<span className="answer-bars-label">{bar.label}</span>
					<Progress
						value={total === 0 ? 0 : (bar.count / total) * 100}
						ariaLabel={`${bar.label}: ${bar.count} van ${total}`}
					/>
					<span className="answer-bars-percent">{calculatePercent(bar.count, total)}</span>
				</li>
			))}
		</ul>
	);
};

export default AnswerBars;
