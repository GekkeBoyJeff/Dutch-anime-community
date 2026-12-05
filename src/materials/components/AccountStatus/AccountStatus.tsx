// AccountStatus is a member's standing in the Discord server, as on "Jij": the status, what it means, how many yellow
// and red warnings count now (each counter goes to two), what happens next, and where to ask a question or appeal.
// The words come ready from the page; this component only lays them out.

import { classNames } from '@/lib/classNames';
import Link from '@/materials/basics/Link/Link';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';

// Where a member stands: all in order (good), a yellow warning counts (yellow), or a red warning counts or they are
// banned (red).
export type AccountStatusTone = 'good' | 'yellow' | 'red';

// One of the two counters: how many yellow or red warnings count right now, out of two.
export type AccountStatusMeter = {
	// Which counter: yellow or red.
	tone: 'yellow' | 'red';
	// Its name, e.g. "Geel".
	label: string;
	// How many warnings of this colour count now: 0, 1 or 2.
	count: number;
	// What the count means, e.g. "1 van 2 · twee gele worden één rode".
	text: string;
};

// Where a question or an appeal goes: a ticket on Discord.
export type AccountStatusAppeal = {
	// The question before the link, e.g. "Vragen of bezwaar?".
	question: string;
	// The words of the link, e.g. "Open een ticket op Discord".
	value: string;
	// The address of the ticket channel on Discord.
	url: string;
};

export type AccountStatusProps = {
	// The colour of the status (see AccountStatusTone).
	tone: AccountStatusTone;
	// The status in a few words, e.g. "Alles in orde" or "1 gele warn".
	status: string;
	// Where you stand in one line, e.g. "Er telt geen warn mee".
	title: string;
	// What it means, e.g. "Een gele warn telt een jaar mee."
	text: string;
	// The yellow and the red counter. Left out for a ban, when the counters do not matter. Defaults to none.
	items?: AccountStatusMeter[];
	// What happens next, e.g. "Nog één gele en de twee worden een rode."
	note?: string;
	// Where a question or an appeal goes.
	appeal: AccountStatusAppeal;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// Two warnings of one colour make the next step: two yellow become a red, two red mean a ban.
const WARNINGS_PER_STEP = 2;

const AccountStatus = ({
	tone,
	status,
	title,
	text,
	items = [],
	note,
	appeal,
	className,
}: AccountStatusProps) => {
	return (
		<div className={classNames('account-status', className)}>
			<Tag
				value={status}
				tone={tone}
				isPill
			/>
			<Title
				value={title}
				size={3}
				element="p"
			/>
			<p className="body is-small account-status-description">{text}</p>

			{items.length > 0 && (
				<dl className="account-status-meters">
					{items.map((meter) => (
						<div
							key={meter.tone}
							className="account-status-meter"
						>
							<dt className="body is-small account-status-meter-label">{meter.label}</dt>
							<dd className={classNames('account-status-meter-bar', `is-${meter.tone}`)}>
								{Array.from({ length: WARNINGS_PER_STEP }, (_, index) => (
									<span
										key={index}
										className={classNames('account-status-meter-step', index < meter.count && 'is-counted')}
									/>
								))}
							</dd>
							<dd className="body is-small account-status-meter-text">{meter.text}</dd>
						</div>
					))}
				</dl>
			)}

			{note && (
				<p className="body is-small account-status-note">{note}</p>
			)}

			<p className="account-status-appeal">
				<span className="body is-small account-status-question">{appeal.question}</span>
				<Link
					value={appeal.value}
					url={appeal.url}
					target="_blank"
					icon="arrow-up-right"
				/>
			</p>
		</div>
	);
};

export default AccountStatus;
