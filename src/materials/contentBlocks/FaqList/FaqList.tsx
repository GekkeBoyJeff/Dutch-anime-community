'use client';

// FaqList is the "Vragen" block: questions that each open to their answer, with the head beside them, as the last block
// of most pages above the footer.

// 'use client' makes this component also run in the browser: which questions are open is React state.
import { useState } from 'react';

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Accordion from '@/materials/components/Accordion/Accordion';
import type { AccordionItem } from '@/materials/components/Accordion/Accordion';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

export type FaqListProps = {
	// The head (see SectionHeadProps): the word from the menu ('Vragen'), one sentence ('Vragen.', or 'Voor het eerst?'
	// on an event), where to ask a question that is not in the list, and the link to that place ('Naar
	// #contact-staff op Discord').
	heading: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 2.
	level?: 1 | 2;
	// The questions and their answers, top to bottom. Defaults to none.
	items?: AccordionItem[];
	// The section's colour: White ('white') where the section above is Paper. Defaults to Paper ('light').
	colorset?: Colorset;
};

const FaqList = ({
	heading,
	level = 2,
	items = [],
	colorset = 'light',
}: FaqListProps) => {
	// The first question starts open, so the answer to the most asked question is read without a click.
	const [first] = items;
	const [openIds, setOpenIds] = useState(first ? [first.id] : []);

	return (
		<Section
			colorset={colorset}
			className="faq-list"
		>
			<Container>
				<Columns>
					<Column
						span={{
							default: 12,
							desktop: 4,
						}}
					>
						<SectionHead
							{...heading}
							level={level}
						/>
					</Column>

					<Column
						span={{
							default: 12,
							desktop: 7,
						}}
						offset={{
							desktop: 5,
						}}
					>
						<Accordion
							items={items}
							open={openIds}
							onOpenChange={setOpenIds}
						/>
					</Column>
				</Columns>
			</Container>
		</Section>
	);
};

export default FaqList;
