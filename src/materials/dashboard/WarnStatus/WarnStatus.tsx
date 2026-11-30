// WarnStatus is where a member stands with their warns, in a dossier under "Leden" and under "Jij": the status, a
// counter for yellow and one for red (each goes to two), and the rule in one line. The page counts the warns.

import { classNames } from '@/lib/classNames';
import Tag from '@/materials/basics/Tag/Tag';

export type WarnStatusProps = {
	// The status in a few words ("1 gele warn", "Gebannen", "Alles in orde").
	status: string;
	// The colour of the status: 'good' (green), 'yellow' or 'red'.
	tone: 'good' | 'yellow' | 'red';
	// How many yellow warns count now: 0, 1 or 2.
	yellow: number;
	// How many red warns count now: 0, 1 or 2.
	red: number;
	// Extra classes on the root element.
	className?: string;
};

// Two warns of one colour make the next step: two yellow become a red, two red mean a ban.
const WARNS_PER_STEP = 2;

// The two counters, yellow first.
const METERS = [
	{
		colour: 'yellow',
		label: 'Geel',
	},
	{
		colour: 'red',
		label: 'Rood',
	},
] as const;

const WarnStatus = ({
	status,
	tone,
	yellow,
	red,
	className,
}: WarnStatusProps) => {
	const counts = {
		yellow,
		red,
	};

	return (
		<div className={classNames('warn-status', className)}>
			<Tag
				value={status}
				tone={tone}
				isPill
			/>
			<dl className="warn-status-meters">
				{METERS.map((meter) => (
					<div
						key={meter.colour}
						className="warn-status-meter"
					>
						<dt className="body is-small">{meter.label}</dt>
						{/* The bar is hidden from screen readers: the "1 van 2" after it says the same in words. */}
						<dd
							className={classNames('warn-status-bar', `is-${meter.colour}`)}
							aria-hidden="true"
						>
							{Array.from({ length: WARNS_PER_STEP }, (_, index) => (
								<span
									key={index}
									className={classNames('warn-status-step', index < counts[meter.colour] && 'is-counted')}
								/>
							))}
						</dd>
						<dd className="body is-small warn-status-count">{`${Math.min(counts[meter.colour], WARNS_PER_STEP)} van ${WARNS_PER_STEP}`}</dd>
					</div>
				))}
			</dl>
			<p className="body is-small warn-status-rule">Twee gele worden samen één rode. Een tweede rode is een ban.</p>
		</div>
	);
};

export default WarnStatus;
