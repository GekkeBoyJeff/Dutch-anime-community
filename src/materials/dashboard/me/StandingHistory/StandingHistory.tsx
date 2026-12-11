// StandingHistory is "Waarom" on "Jij": the member's warnings and ban in the Discord server on one line through time,
// each with its date, colour, reason and how long it counts. The member sees what happened, not who reported it or which
// yakuza gave it.

import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';

// One warning or ban in the history.
export type StandingEvent = {
	// What it is: a yellow or a red warning, or a ban. It sets the colour of the dot and the tag ("Geel", "Rood", "Ban").
	kind: 'yellow' | 'red' | 'ban';
	// When it happened, written out, e.g. "28 mrt 2026".
	date: string;
	// What it was about, e.g. "Onaardig tegen een ander lid".
	title: string;
	// More about it, in a sentence, e.g. "Je tweede gele warn; samen werden ze één rode.". Defaults to none.
	text?: string;
	// How long it counts, or what to do about it, e.g. "Telt tot maart 2028". Defaults to none.
	meta?: string;
};

export type StandingHistoryProps = {
	// Every warning and ban that still counts, newest first.
	items: StandingEvent[];
};

// The tag of each kind of event: its word and its colour.
const TAGS = {
	yellow: {
		value: 'Geel',
		tone: 'yellow',
	},
	red: {
		value: 'Rood',
		tone: 'red',
	},
	ban: {
		value: 'Ban',
		tone: 'red',
	},
} as const;

const StandingHistory = ({ items }: StandingHistoryProps) => {
	return (
		<ol className="standing-history">
			{items.map((event) => (
				<li
					key={`${event.date}-${event.title}`}
					className={`standing-history-event is-${event.kind}`}
				>
					<p className="body is-small standing-history-date">{event.date}</p>
					<span
						className="standing-history-dot"
						aria-hidden="true"
					/>
					<div className="standing-history-body">
						<p className="standing-history-head">
							<Tag
								value={TAGS[event.kind].value}
								tone={TAGS[event.kind].tone}
							/>
							<Title
								text={event.title}
								size={4}
								element="span"
							/>
						</p>
						{event.text && (
							<p className="body standing-history-reason">{event.text}</p>
						)}
						{event.meta && (
							<p className="body is-small standing-history-meta">{event.meta}</p>
						)}
					</div>
				</li>
			))}
		</ol>
	);
};

export default StandingHistory;
