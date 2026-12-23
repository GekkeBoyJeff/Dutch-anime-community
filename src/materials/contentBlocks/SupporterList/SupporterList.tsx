// SupporterList is the "Lijst van supporters" block: the names of everyone who gave to DAC, in lines under one big
// word, as on Steun DAC. A dot before each name shows the metal of their supporter tier; higher tiers come first and
// are written larger, and who gave less than the first tier comes last, without a dot. Members who gave turn their own
// name on or off under Jij, so the list is whoever chose to be on it.

import { classNames } from '@/lib/classNames';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import type { MemberCardTier } from '@/modules/members/components/MemberCard/MemberCard';

// What someone gave to DAC: enough for a supporter tier, or less ('donor', without a dot).
export type SupporterKind = MemberCardTier | 'donor';

// One name under the big word.
export type SupporterPerson = {
	// The name as the member chose to show it.
	name: string;
	// Their supporter tier from everything they gave, or 'donor' below the first (see SupporterKind).
	kind: SupporterKind;
};

// One line of the legend under the names: a tier and its name on screen.
export type SupporterLegendItem = {
	// Which tier this line explains; its dot looks like the dots of that tier.
	kind: MemberCardTier;
	// The name: 'Kyoudai'.
	name: string;
};

export type SupporterListProps = {
	// The section's colour, one of the colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// A word above the big word, the word from the menu: 'Supporters'.
	label?: string;
	// The big word above the names: 'Thank you'.
	title: string;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// Everyone who gave and chose to show their name, in the order they are shown: the highest tier first, then who
	// gave less than the first tier. loadSupporters fills it. Defaults to none.
	items?: SupporterPerson[];
	// The legend under the names, what each dot means, from the highest tier down. Defaults to none.
	legend?: SupporterLegendItem[];
	// The line under the legend: who is on it, and where you turn your own name on or off.
	note?: string;
	// How many gave but did not turn their name on (loadSupporters counts them). They are counted in one sentence after
	// the note. Defaults to 0.
	anonymousCount?: number;
};

// The sentence after the note that counts who stays anonymous, or nothing when nobody does.
const describeAnonymous = (count: number): string => {
	if (count === 0) {
		return '';
	}

	if (count === 1) {
		return 'En één persoon die liever anoniem blijft.';
	}

	return `En ${count} mensen die liever anoniem blijven.`;
};

const SupporterList = ({
	colorset = 'white',
	label,
	title,
	level = 2,
	items = [],
	legend = [],
	note,
	anonymousCount = 0,
}: SupporterListProps) => {
	// The note with the count after it, as one line under the legend.
	const visibleNote = [note, describeAnonymous(anonymousCount)].filter(Boolean).join(' ');

	return (
		<Section
			colorset={colorset}
			className="supporter-list"
		>
			<Container>
				<Columns>
					<Column span={12}>
						<div className="supporter-list-body">
							{label && (
								<p className="supporter-list-label">{label}</p>
							)}

							<Title
								value={title}
								size="jumbo"
								element={`h${level}`}
							/>

							{items.length > 0 ? (
								<ul className="supporter-list-items">
									{items.map((person, index) => (
										<li
											// Two people may show the same name, and the list never changes order.
											key={index}
											className={classNames('supporter-list-item', `is-${person.kind}`)}
										>
											{person.kind !== 'donor' && (
												<span
													className="supporter-list-dot"
													aria-hidden="true"
												/>
											)}
											{person.name}
										</li>
									))}
								</ul>
							) : (
								<p className="body supporter-list-empty">Hier komen de namen van wie DAC steunt.</p>
							)}

							<div className="supporter-list-footer">
								<ul className="supporter-list-legend">
									{legend.map((item) => (
										<li
											key={item.kind}
											className={classNames('supporter-list-legend-item', `is-${item.kind}`)}
										>
											<span
												className="supporter-list-dot"
												aria-hidden="true"
											/>
											{item.name}
										</li>
									))}
								</ul>
								{visibleNote && (
									<p className="supporter-list-note">{visibleNote}</p>
								)}
							</div>
						</div>
					</Column>
				</Columns>
			</Container>
		</Section>
	);
};

export default SupporterList;
