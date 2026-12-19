'use client';

// DonationPicker is the "Donatiekiezer" block: why to give, and one white panel with your member card and the choice of
// an amount for Ko-fi, as at the top of Steun DAC. Whoever gives gets a metal rim on their card, and the card in the
// panel shows the rim of the amount being chosen, so you see what you get. Its head (label, title, intro) is its own
// rather than a SectionHead: the page's large title stands in the narrow column beside the panel.

// 'use client' makes this block also run in the browser: it keeps the chosen amount in state, so the card shows the rim
// of that amount.

import { useState } from 'react';

import type { Action } from '@/materials/basics/Actions/Actions';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import GoldLines from '@/materials/basics/GoldLines/GoldLines';
import Link from '@/materials/basics/Link/Link';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import Title from '@/materials/basics/Title/Title';
import type { NoteProps } from '@/materials/components/Note/Note';
import MemberCard from '@/modules/members/components/MemberCard/MemberCard';
import AmountPicker, { getGivenTier } from '@/modules/money/components/AmountPicker/AmountPicker';
import type { AmountChoice, AmountPickerContent } from '@/modules/money/components/AmountPicker/AmountPicker';

// The example member card in the panel, as the page stores it. It is always a plain member's card ("Lid") with a
// made-up code on its back, and it takes the rim and the name of the tier that is chosen.
type DonationPickerCard = {
	// The name on the card: 'Name Surname'.
	name: string;
	// The Discord handle, with the @.
	handle: string;
	// The favourite anime.
	favoriteAnime: string;
	// How many times the card was scanned at the stand.
	visits: number;
	// The line under the card that says it can be turned. Defaults to none.
	dragHint?: string;
	// The line under the card while its back shows. Defaults to none.
	backHint?: string;
};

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
	// The example member card in the panel (see DonationPickerCard).
	card: DonationPickerCard;
	// The choice of an amount beside the card: its words, the amounts with what each gives, and the DAC page on Ko-fi.
	// It starts on Kaikei, the middle amount.
	picker: AmountPickerContent;
	// One line for someone who would rather help than give: a title in bold, a sentence and a link to Help mee, under the
	// intro (under the panel on a tablet and a phone). Leave it out for none.
	help?: NoteProps;
};

// The code on the back of the example card: made up, so no stand ever scans it as someone's card.
const EXAMPLE_CARD_TOKEN = 'dac-demo-7f3k9q2m';

// The choice when the page opens: Kaikei, the middle amount.
const START_CHOICE: AmountChoice = {
	option: 'kaikei',
	ownAmount: '',
};

type HelpLineProps = {
	// The words in bold at the start: 'Liever helpen dan geven?'.
	title: string;
	// The sentence after it. Defaults to none.
	text?: string;
	// The link at the end, to Help mee. Defaults to none.
	action?: Action;
};

// The line for someone who would rather help than give: a title in bold, a sentence and a link.
const HelpLine = ({
	title,
	text,
	action,
}: HelpLineProps) => (
	<p className="body is-small donation-picker-help-text">
		<strong className="donation-picker-help-title">{title}</strong>
		{text && ` ${text}`}
		{action?.url && (
			<>
				{' '}
				<Link
					value={action.value}
					url={action.url}
					icon="arrow-right"
				/>
			</>
		)}
	</p>
);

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
	const [choice, setChoice] = useState<AmountChoice>(START_CHOICE);
	const givenTier = getGivenTier(picker.items ?? [], choice);

	return (
		<Section
			colorset={colorset}
			size="s"
			className="donation-picker"
		>
			<Container>
				<Columns>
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
							/>
						)}
					</Column>

					<Column
						span={{
							default: 12,
							desktop: 8,
						}}
						className="donation-picker-panel-column"
					>
						<div
							className="donation-picker-panel"
							data-colorset="white"
						>
							<Columns>
								<Column
									span={{
										default: 12,
										tablet: 6,
									}}
								>
									<div
										className="donation-picker-card"
										data-colorset="primary"
									>
										<GoldLines />
										<MemberCard
											rank="member"
											rankLabel="Lid"
											name={card.name}
											handle={card.handle}
											favoriteAnime={card.favoriteAnime}
											visits={card.visits}
											cardToken={EXAMPLE_CARD_TOKEN}
											tier={givenTier?.tier}
											tierLabel={givenTier?.name}
											dragHint={card.dragHint}
											backHint={card.backHint}
											size="m"
											isInteractive
										/>
									</div>
								</Column>
								<Column
									span={{
										default: 12,
										tablet: 6,
									}}
								>
									<AmountPicker
										title={picker.title}
										items={picker.items}
										ownBenefits={picker.ownBenefits}
										url={picker.url}
										note={picker.note}
										value={choice}
										onValueChange={setChoice}
									/>
								</Column>
							</Columns>
						</div>
					</Column>

					{help?.title && (
						<Column
							span={{
								default: 12,
								desktop: 4,
							}}
							className="donation-picker-help"
						>
							<HelpLine
								title={help.title}
								text={help.text}
								action={help.action}
							/>
						</Column>
					)}
				</Columns>
			</Container>
		</Section>
	);
};

export default DonationPicker;
