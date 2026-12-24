import { classNames } from '@/lib/classNames';
import Tag from '@/materials/basics/Tag/Tag';
import { RED_WARNS_FOR_A_BAN } from '@/modules/members/lib/getStanding';

export type WarnStatusProps = {
	// The status in a few words ("1 gele warn", "Gebannen", "Alles in orde").
	status: string;
	// The colour of the status: 'good' (green), 'yellow' or 'red'.
	tone: 'good' | 'yellow' | 'red';
	// How many yellow warns count now: 0, 1 or 2.
	yellow: number;
	// How many red warns count now: 0 to 3.
	red: number;
	// Extra classes on the root element.
	className?: string;
};

// The two counters, yellow first, each with the warns that make the next step: two yellow become a red, the third red
// is a ban.
const METERS = [
	{
		colour: 'yellow',
		label: 'Geel',
		steps: 2,
	},
	{
		colour: 'red',
		label: 'Rood',
		steps: RED_WARNS_FOR_A_BAN,
	},
] as const;

/**
 * WarnStatus is where a member stands with their warns, in a dossier under "Leden": the status, a
 * counter for yellow (to two) and one for red (to three), and the rules in a few lines. The page counts the warns.
 */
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
						<dd
							className={classNames('warn-status-bar', `is-${meter.colour}`)}
							aria-hidden="true"
						>
							{Array.from({ length: meter.steps }, (_, index) => (
								<span
									key={index}
									className={classNames('warn-status-step', index < counts[meter.colour] && 'is-counted')}
								/>
							))}
						</dd>
						<dd className="body is-small warn-status-count">{`${Math.min(counts[meter.colour], meter.steps)} van ${meter.steps}`}</dd>
					</div>
				))}
			</dl>
			<p className="body is-small warn-status-rule">
				Een gele warn is een uur mute, en twee gele worden samen één rode. Een rode is eerst een dag mute, dan een week, en de
				derde rode is een ban.
			</p>
		</div>
	);
};

export default WarnStatus;
