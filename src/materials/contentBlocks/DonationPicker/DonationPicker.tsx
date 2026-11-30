'use client';

// DonationPicker is the "Donatiekiezer" block: why to give, a member card, and a card to choose an amount and go to
// Ko-fi, as at the top of Steun DAC. Whoever gives gets a metal rim on their card, and the card shows the rim of the
// amount being chosen, so you see what you get.

import { useState } from 'react';

import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import AmountPicker from '@/materials/components/AmountPicker/AmountPicker';
import type { AmountPickerProps } from '@/materials/components/AmountPicker/AmountPicker';
import MemberCard from '@/materials/components/MemberCard/MemberCard';
import type { MemberCardProps, MemberCardTier } from '@/materials/components/MemberCard/MemberCard';
import Note from '@/materials/components/Note/Note';
import type { NoteProps } from '@/materials/components/Note/Note';

export type DonationPickerProps = {
	// The section's colour: Paper ('light') or Butter ('primary'). Defaults to 'light'.
	colorset?: Colorset;
	// A word above the title: 'Steun DAC'.
	label?: string;
	// The title of the page, one sentence with a full stop: 'Eén keer geven, als je wilt.'.
	title: string;
	// The heading level of the block's title: 1 when the block opens the page, so its title is the page's only <h1>; 2
	// lower on a page. The page sets it from the block's place (PageBlocks). Defaults to 1.
	level?: 1 | 2;
	// One or two sentences under the title.
	intro?: string;
	// The member card beside the choice. It takes the rim of the tier that is chosen, so its own tier is ignored.
	card: MemberCardProps;
	// The white card to choose an amount: its words, the amounts with what each gives, and the DAC page on Ko-fi.
	// DonationPicker starts it on Kaikei and follows the choice itself.
	picker: AmountPickerProps;
	// The note for someone who would rather help than give: a title, one sentence and a link to Help mee. Leave it out
	// for none.
	help?: NoteProps;
};

// The tier chosen when the page opens: Kaikei, the middle amount.
const DEFAULT_TIER: MemberCardTier = 'kaikei';

const DonationPicker = ({
	colorset = 'light',
	label,
	title,
	level = 1,
	intro,
	card,
	picker,
	help,
}: DonationPickerProps) => {
	const [tier, setTier] = useState<MemberCardTier | null>(DEFAULT_TIER);

	return (
		<Section
			colorset={colorset}
			size="s"
			className="donation-picker"
		>
			<Container>
				<Columns className="donation-picker-grid">
					<Column
						span={{
							default: 12,
							desktop: 4,
						}}
						className="donation-picker-text"
					>
						{label && (
							<p className="donation-picker-label">{label}</p>
						)}
						<Title
							value={title}
							size={1}
							element={`h${level}`}
						/>
						{intro && (
							<Content
								value={intro}
								size="large"
								className="donation-picker-intro"
							/>
						)}
					</Column>

					<Column
						span={{
							default: 12,
							tablet: 6,
							desktop: 3,
						}}
						className="donation-picker-card"
					>
						<div className="donation-picker-card-stage">
							<MemberCard
								{...card}
								tier={tier ?? undefined}
								size="m"
								isInteractive
							/>
						</div>
					</Column>

					<Column
						span={{
							default: 12,
							tablet: 6,
							desktop: 5,
						}}
						className="donation-picker-picker"
					>
						<AmountPicker
							{...picker}
							defaultTier={DEFAULT_TIER}
							onTierChange={setTier}
						/>
					</Column>

					{help && (
						<Column
							span={{
								default: 12,
								tablet: 6,
								desktop: 4,
							}}
							className="donation-picker-help"
						>
							<Note
								{...help}
								actionStyle="link"
								className="donation-picker-help-note"
							/>
						</Column>
					)}
				</Columns>
			</Container>
		</Section>
	);
};

export default DonationPicker;
