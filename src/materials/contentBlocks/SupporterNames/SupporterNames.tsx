// SupporterNames is the "Namen van supporters" block: the names of everyone who gave to DAC (by their supporter tier) or
// helped at the stand or a meetup, in lines under one big word, as on Steun DAC. Members turn their own name on or off
// under Jij, so the list is whoever chose to be on it.

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import ThankYou from '@/materials/components/ThankYou/ThankYou';
import type { ThankYouLegendItem, ThankYouPerson } from '@/materials/components/ThankYou/ThankYou';

export type SupporterNamesProps = {
	// The section's colour, one of the five colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// A word above the names, the word from the menu: 'Supporters'.
	label?: string;
	// The big word above the names: 'Thank you'.
	title: string;
	// Everyone who gave or helped and chose to show their name, each with what they did. loadSupporters fills it.
	// Defaults to none.
	items?: ThankYouPerson[];
	// The legend under the names, what each dot means, from the highest tier down and then the helpers. Defaults to
	// none.
	legend?: ThankYouLegendItem[];
	// The line under the legend: who is on it, and where you turn your own name on or off.
	note?: string;
	// How many gave or helped but did not turn their name on (loadSupporters counts them). They are counted in one
	// sentence after the note. Defaults to 0.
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

const SupporterNames = ({
	colorset = 'white',
	label,
	title,
	items = [],
	legend = [],
	note,
	anonymousCount = 0,
}: SupporterNamesProps) => {
	// The note with the count after it, as one line under the legend.
	const visibleNote = [note, describeAnonymous(anonymousCount)].filter(Boolean).join(' ');

	return (
		<Section
			colorset={colorset}
			className="supporter-names"
		>
			<Container>
				<Columns>
					<Column span={12}>
						<ThankYou
							label={label}
							title={title}
							items={items}
							legend={legend}
							note={visibleNote || undefined}
						/>
						{items.length === 0 && (
							<p className="body supporter-names-empty">Hier komen de namen van wie DAC steunt.</p>
						)}
					</Column>
				</Columns>
			</Container>
		</Section>
	);
};

export default SupporterNames;
