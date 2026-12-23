// RosterPhaseStrip is the strip above a con's roster for the event team: the phase as a tag, what it means, the rules of
// the blocks, and the step the phase asks.

import { formatDate } from '@/lib/formatDates';
import { formatHours } from '@/lib/formatHours';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Tag from '@/materials/basics/Tag/Tag';
import type { LoadedConEdition } from '@/modules/events/data/conEdition';
import { buildRosterPhaseTag } from '@/modules/events/lib/buildRosterPhaseTag';
import { formatSignupDeadline } from '@/modules/events/lib/formatSignupDeadline';

// The day after the closing date, from when the roster is fixed ("woensdag 19 nov").
const formatFixedSince = (closesAt: string): string => {
	const next = new Date(closesAt);

	next.setMinutes(next.getMinutes() + 1);
	return formatDate(next, 'weekdayShortDay');
};

// What the phase of the roster means for the event team.
const describePhase = ({ settings, phase }: LoadedConEdition): string => {
	const closesAt = settings.signup_closes_at;

	switch (phase) {
		case 'open':
			return `Inschrijven kan ${formatSignupDeadline(settings)}. De staff kiest zelf; jij ziet het hier binnenkomen.`;
		case 'passing':
			return `De staff geeft ${formatSignupDeadline(settings)} door wanneer ze kunnen. Jij kunt ze al in blokken zetten; niemand ziet iets tot je verstuurt.`;
		case 'dealing':
			return 'De staff gaf door wanneer ze kunnen. Jij zet ze in blokken; niemand ziet iets tot je verstuurt.';
		case 'fixed':
			return settings.team_fills_roster
				? 'Iedereen kreeg zijn blokken. Wie toch niet kan, vraagt het jou.'
				: `${closesAt ? `Sinds ${formatFixedSince(closesAt)}. ` : ''}De staff vult alleen nog een gat; eruit gaat via jou.`;
		case 'on_the_day':
			return 'Wat begonnen of geweest is, ligt vast. Wat komt, pas jij nog aan.';
	}
};

export type RosterPhaseStripProps = {
	// The con, for the phase and the rules of its blocks.
	edition: LoadedConEdition;
	// The step the phase asks of the event team. Defaults to none.
	action?: ButtonProps;
};

const RosterPhaseStrip = ({
	edition,
	action,
}: RosterPhaseStripProps) => {
	const { block_minutes: blockMinutes, min_per_block: min, max_per_block: max } = edition.settings;

	return (
		<div className="roster-tab-phase">
			<Tag
				{...buildRosterPhaseTag(edition)}
				isPill
			/>
			<p className="body is-small roster-tab-phase-text">{describePhase(edition)}</p>
			<p className="body is-caption roster-tab-hint">{`Blokken van ${formatHours(blockMinutes)} · min. ${min}, max. ${max}`}</p>
			{action && <Button {...action} />}
		</div>
	);
};

export default RosterPhaseStrip;
