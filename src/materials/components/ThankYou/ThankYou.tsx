// ThankYou is the names of everyone who gave to DAC or helped, in lines under one big word. A dot before each name
// shows what they did: the metal of their supporter tier, or a ring for a helper. Higher tiers come first and are
// written larger, and the lines wrap, so any number of names fits at every screen width.

import { classNames } from '@/lib/classNames';
import Title from '@/materials/basics/Title/Title';
import type { MemberCardTier } from '@/materials/components/MemberCard/MemberCard';

// What someone did for DAC: gave (and so reached a supporter tier), or helped at the stand or a meetup.
export type ThankYouKind = MemberCardTier | 'helper';

// One name under the big word.
export type ThankYouPerson = {
	// The name as the member chose to show it.
	name: string;
	// Whether they gave (their tier) or helped (see ThankYouKind).
	kind: ThankYouKind;
};

// One line of the legend under the names: a kind and its name on screen.
export type ThankYouLegendItem = {
	// Which kind this line explains; its dot looks like the dots of that kind.
	kind: ThankYouKind;
	// The name: 'Kyoudai', or 'Helpt mee' for a helper.
	name: string;
};

export type ThankYouProps = {
	// A word above the big word, the word from the menu: 'Supporters'.
	label?: string;
	// The big word above the names: 'Thank you'.
	title: string;
	// Everyone who gave or helped and chose to show their name, in the order they are shown: the highest tier first,
	// then the helpers. Members turn their name on or off themselves, under "Jij". Defaults to none.
	items?: ThankYouPerson[];
	// The legend under the names, what each dot means, from the highest tier down and then the helpers. Defaults to
	// none.
	legend?: ThankYouLegendItem[];
	// The line under the legend: who is on it, how many stay anonymous, and where you turn your own name on or off.
	note?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const ThankYou = ({
	label,
	title,
	items = [],
	legend = [],
	note,
	className,
}: ThankYouProps) => (
	<div className={classNames('thank-you', className)}>
		{label && (
			<p className="thank-you-label">{label}</p>
		)}

		<Title
			value={title}
			size="jumbo"
			element="h2"
			className="thank-you-title"
		/>

		<ul className="thank-you-names">
			{items.map((person, index) => (
				<li
					// Two people may show the same name, and the list never changes order.
					key={index}
					className={classNames('thank-you-name', `is-${person.kind}`)}
				>
					<span
						className="thank-you-dot"
						aria-hidden="true"
					/>
					{person.name}
				</li>
			))}
		</ul>

		<div className="thank-you-footer">
			<ul className="thank-you-legend">
				{legend.map((item) => (
					<li
						key={item.kind}
						className={classNames('thank-you-legend-item', `is-${item.kind}`)}
					>
						<span
							className="thank-you-dot"
							aria-hidden="true"
						/>
						{item.name}
					</li>
				))}
			</ul>
			{note && (
				<p className="thank-you-note">{note}</p>
			)}
		</div>
	</div>
);

export default ThankYou;
