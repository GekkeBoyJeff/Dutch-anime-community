'use client';

import { useEffect, useState } from 'react';

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';

// One part of the statement, with its own heading in the list "Op deze pagina".
export type TextWithContentsPart = {
	// The anchor of the part, so a link can jump to it: 'cookies' for /privacy#cookies (the footer's Cookies link).
	id: string;
	// The heading: 'Wat we bewaren'.
	title: string;
	// The text. May contain simple HTML: paragraphs, a list, a link.
	text: string;
};

export type TextWithContentsProps = {
	// The section's colour, one of the colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// The head of the page (see SectionHeadProps): the word from the menu, one sentence with a full stop ('Wat we van
	// je bewaren.') and one sentence beside it.
	heading: SectionHeadProps;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 1.
	level?: 1 | 2;
	// The caption above the list of parts: 'Op deze pagina'.
	contentsLabel: string;
	// When the text last changed: 'Bijgewerkt op 1 november 2026'.
	updated: string;
	// The parts, top to bottom.
	items: TextWithContentsPart[];
};

/**
 * TextWithContents is the "Tekst met inhoudsopgave" block: a long text in parts, with a list of its parts beside it
 * that marks the part being read, so the reader keeps their place. The whole Privacy page is one.
 */
const TextWithContents = ({
	colorset = 'white',
	heading,
	level = 1,
	contentsLabel,
	updated,
	items,
}: TextWithContentsProps) => {
	const [currentId, setCurrentId] = useState(items[0]?.id);

	// Marks the part whose heading last passed the top third of the screen. An IntersectionObserver lets the browser
	// report when a heading enters that area (the -66% bottom margin cuts the screen to its top third), instead of
	// running code on every scroll. disconnect() stops it when the block goes away.
	useEffect(() => {
		const observer = new IntersectionObserver((entries) => {
			const passed = entries.find((entry) => entry.isIntersecting);
			if (passed) {
				setCurrentId(passed.target.id);
			}
		}, {
			rootMargin: '0px 0px -66% 0px',
		});
		items.forEach((part) => {
			const heading = document.getElementById(part.id);
			if (heading) {
				observer.observe(heading);
			}
		});

		return () => observer.disconnect();
	}, [items]);

	return (
		<Section
			element="header"
			colorset={colorset}
			className="text-with-contents"
		>
			<Container>
				<SectionHead
					{...heading}
					level={level}
				/>

				<Columns>
					<Column
						span={{
							default: 12,
							desktop: 3,
						}}
					>
						<nav
							aria-label={contentsLabel}
							className="text-with-contents-contents"
						>
							<p className="body is-caption text-with-contents-contents-label">{contentsLabel}</p>
							{items.map((part) => (
								<Interactive
									key={part.id}
									url={`#${part.id}`}
									ariaCurrent={part.id === currentId ? 'location' : undefined}
									value={part.title}
									className="body is-small"
								/>
							))}
						</nav>
					</Column>

					<Column
						span={{
							default: 12,
							desktop: 7,
						}}
						offset={{
							desktop: 4,
						}}
					>
						<p className="body is-small text-with-contents-updated">{updated}</p>
						{items.map((part) => (
							<div
								key={part.id}
								className="text-with-contents-part"
							>
								<Title
									id={part.id}
									value={part.title}
									size={3}
									element="h2"
								/>
								<Content
									value={part.text}
									size="standard"
								/>
							</div>
						))}
					</Column>
				</Columns>
			</Container>
		</Section>
	);
};

export default TextWithContents;
