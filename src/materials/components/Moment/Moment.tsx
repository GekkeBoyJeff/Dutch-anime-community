// Moment is one event at a point in time: a date marker, a dot on a rail and a title. Put several in a Moment.List and
// the dots join into a timeline, so the order and the gaps are easy to see.

import { classNames } from '@/lib/classNames';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Skeleton from '@/materials/basics/Skeleton/Skeleton';

export type MomentProps = {
	// The point in time shown on the rail, already written out, e.g. '22 aug'.
	marker: string;
	// The same moment as an ISO date or time, so the marker becomes a <time> element. Leave it out
	// for a marker that is not a date, such as 'vandaag'.
	dateTime?: string;
	// What happens or happened.
	title: string;
	// A second line, such as a time or a place.
	meta?: string;
	// Whether it is in the past, happening now or still to come; each gets its own dot shape.
	// Defaults to 'upcoming'.
	state?: 'past' | 'now' | 'upcoming';
	// Colours the dot as good, a warning or bad news. Defaults to 'neutral'.
	tone?: 'neutral' | 'positive' | 'warning' | 'negative';
	// Makes the entry a link to this address.
	url?: string;
	// A short text at the end of the row.
	trailing?: string;
	// Shows grey placeholders instead of the text while the data loads. Defaults to false.
	isLoading?: boolean;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

export type MomentListProps = {
	// The moments, in reading order.
	items: MomentProps[];
	// Extra class names on the list, for the consumer's own styling.
	className?: string;
};

// The parts of a moment that MomentBody shows; they mean the same as in MomentProps.
type MomentBodyProps = {
	title: string;
	meta?: string;
	trailing?: string;
	isLoading: boolean;
};

// The title, the meta line and the trailing text of one moment.
const MomentBody = ({ title, meta, trailing, isLoading }: MomentBodyProps) => {
	if (isLoading) {
		return (
			<span className="moment-body">
				<span className="moment-title">
					<Skeleton width="65%" />
				</span>
				<span className="moment-meta">
					<Skeleton height="0.8rem" width="40%" />
				</span>
			</span>
		);
	}

	return (
		<>
			<span className="moment-body">
				<span className="moment-title">{title}</span>
				{meta !== undefined && <span className="moment-meta">{meta}</span>}
			</span>
			{trailing !== undefined && <span className="moment-trailing">{trailing}</span>}
		</>
	);
};

const Moment = ({
	marker,
	dateTime,
	title,
	meta,
	state = 'upcoming',
	tone = 'neutral',
	url,
	trailing,
	isLoading = false,
	className,
}: MomentProps) => {
	const isNow = state === 'now' && !isLoading;
	const isLinked = Boolean(url) && !isLoading;
	const isTime = Boolean(dateTime) && !isLoading;

	// aria-current tells a screen reader which moment is now. A loading moment is hidden from it: its grey placeholders
	// say nothing.
	return (
		<li
			className={classNames('moment', `is-${state}`, `is-${tone}`, isLoading && 'is-loading', className)}
			aria-current={isNow ? 'date' : undefined}
			aria-hidden={isLoading || undefined}
		>
			{/* The rail is decoration. Its dot has its own shape per state, so past, now and upcoming read apart without
			their colour. */}
			<span className="moment-rail" aria-hidden="true">
				<span className="moment-dot" />
			</span>

			{isTime && (
				<time className="moment-marker" dateTime={dateTime}>
					{marker}
				</time>
			)}
			{!isTime && (
				<span className="moment-marker">
					{isLoading ? <Skeleton width="2.5rem" /> : marker}
				</span>
			)}

			{isLinked ? (
				<Interactive url={url} className="moment-link">
					<MomentBody
						title={title}
						meta={meta}
						trailing={trailing}
						isLoading={isLoading}
					/>
				</Interactive>
			) : (
				<MomentBody
					title={title}
					meta={meta}
					trailing={trailing}
					isLoading={isLoading}
				/>
			)}
		</li>
	);
};

// A list of moments that reads as a timeline.
const MomentList = ({
	items,
	className,
}: MomentListProps) => {
	return (
		<ol className={classNames('moment-list', className)}>
			{items.map((item, index) => (
				<Moment key={index} {...item} />
			))}
		</ol>
	);
};

// Hung on Moment, so one import gives both: <Moment.List items={…} />.
Moment.List = MomentList;

export default Moment;
