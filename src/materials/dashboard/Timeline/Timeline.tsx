// Timeline is the steps something went through and still goes through, top to bottom with a line between them, such as
// an expense claim from "Ingediend" to "Betaald". The colour of each circle says whether that step is done, waits for
// someone, stopped there or is still to come.

import { animateListRows } from '@/lib/animateListRows';
import { classNames } from '@/lib/classNames';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import type { IconMarkTone } from '@/materials/basics/IconMark/IconMark';

// Where a step stands: done (green), waiting for someone (yellow), stopped (red), or still to come (quiet).
export type TimelineState = 'done' | 'waiting' | 'stopped' | 'next';

// The colour of the circle for each state.
const STATE_TONES: Record<TimelineState, IconMarkTone> = {
	done: 'green',
	waiting: 'yellow',
	stopped: 'red',
	next: 'muted',
};

// One step.
export type TimelineStep = {
	// What happened or happens ("Ingediend", "Name kijkt ernaar").
	title: string;
	// When, by whom or what it means, under the title ("Vandaag 17:42", "Meestal binnen 3 dagen"). Defaults to none.
	sub?: string;
	// How the step stands (see TimelineState).
	state: TimelineState;
	// The icon in its circle: a tick, a clock, a cross, a euro.
	icon: IconName;
};

export type TimelineProps = {
	// The steps, first to last.
	items: TimelineStep[];
	// Extra classes on the root element.
	className?: string;
};

const Timeline = ({
	items,
	className,
}: TimelineProps) => {
	return (
		<ol
			ref={animateListRows}
			className={classNames('timeline', className)}
		>
			{items.map((step) => (
				<li
					key={step.title}
					className="timeline-step"
				>
					<IconMark
						icon={step.icon}
						size="s"
						tone={STATE_TONES[step.state]}
					/>
					<span className="timeline-text">
						<span className="timeline-title body">{step.title}</span>
						{step.sub && <span className="timeline-sub body is-small">{step.sub}</span>}
					</span>
				</li>
			))}
		</ol>
	);
};

export default Timeline;
