import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';

import './StandingHistory.scss';

// "Waarom" on "Jij": the member's warnings and ban in the Discord server on one line through time, each with its date,
// colour, reason and how long it counts. The member sees what happened, not who reported it or which yakuza gave it.

// One warning or ban in the history.
type StandingEvent = {
	// What it is: a yellow or a red warning, or a ban. It sets the colour of the dot and the tag.
	kind: 'yellow' | 'red' | 'ban';
	// When it happened, written out, e.g. "28 mrt 2026".
	date: string;
	// The tag, e.g. "Rood" or "Ban".
	tag: string;
	// What it was about, e.g. "Onaardig tegen een ander lid".
	title: string;
	// What happened, in a sentence. Defaults to none.
	reason?: string;
	// How long it counts, or what to do about it, e.g. "Telt tot maart 2028". Defaults to none.
	meta?: string;
};

type StandingHistoryProps = {
	// Every warning and ban that still counts, newest first.
	items: StandingEvent[];
};

// The tag tone for each kind of event.
const TAG_TONES = {
	yellow: 'yellow',
	red: 'red',
	ban: 'red',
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
								value={event.tag}
								tone={TAG_TONES[event.kind]}
							/>
							<Title
								text={event.title}
								size={4}
								element="span"
							/>
						</p>
						{event.reason && (
							<p className="body standing-history-reason">{event.reason}</p>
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
