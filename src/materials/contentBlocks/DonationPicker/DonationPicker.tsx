'use client';

// DonationPicker is the "Donatiekiezer" block, at the top of Steun DAC: why to give, the choice of an amount for Ko-fi, and
// under it what that amount gives: your member card, which takes the metal edge of the tier, and a tile for each reward,
// in colour once the amount reaches it. The tiers, their amounts and their rewards come from the code (supporterTiers.ts),
// because the database gives a member their tier by the same amounts.

// 'use client' makes this block also run in the browser: it keeps the chosen amount in state, so the card and the rewards
// follow it.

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
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import type { NoteProps } from '@/materials/components/Note/Note';
import MemberCard from '@/modules/members/components/MemberCard/MemberCard';
import AmountPicker from '@/modules/money/components/AmountPicker/AmountPicker';
import RewardTile from '@/modules/money/components/RewardTile/RewardTile';
import { getGivenCents, getGivenTier, START_CHOICE } from '@/modules/money/lib/readAmountChoice';
import type { AmountChoice } from '@/modules/money/lib/readAmountChoice';
import { SUPPORTER_REWARDS } from '@/modules/money/lib/supporterTiers';

// The tile of the example member card, as the page stores it. The card is always a plain member's ("Lid") with a made-up
// code on its back, and it takes the edge and the name of the tier that is chosen.
type DonationPickerCard = {
	// A word in a pill above its title: 'Extra'. Defaults to none.
	label?: string;
	// The title of the tile: 'Je kaart glimt mee'. Defaults to none.
	title?: string;
	// The line under it: 'Met de rand van je niveau.'. Defaults to none.
	text?: string;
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
	// The tile of the example member card (see DonationPickerCard).
	card: DonationPickerCard;
	// The line under the button: 'Eenmalig, via Ko-fi.'. Defaults to none.
	note?: string;
	// For someone who would rather help than give, after that line: a question in bold, a sentence and a link to Help mee.
	// Leave it out for none.
	help?: NoteProps;
};

// The code on the back of the example card: made up, so no stand ever scans it as someone's card.
const EXAMPLE_CARD_TOKEN = 'dac-demo-7f3k9q2m';

type DonationPickerLineProps = {
	// The line about giving. Defaults to none.
	note?: string;
	// The question in bold: 'Liever tijd dan geld?'. Defaults to none.
	title?: string;
	// The sentence after it. Defaults to none.
	text?: string;
	// The link at the end, to Help mee. Defaults to none.
	action?: Action;
};

// The line under the button, which also shows the way to whoever would rather help than give.
const DonationPickerLine = ({
	note,
	title,
	text,
	action,
}: DonationPickerLineProps) => (
	<p className="body is-small donation-picker-line">
		{note && `${note} `}
		{title && <strong>{title}</strong>}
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
	note,
	help,
}: DonationPickerProps) => {
	const [choice, setChoice] = useState<AmountChoice>(START_CHOICE);
	const givenCents = getGivenCents(choice);
	const givenTier = getGivenTier(choice);
	// The tiles stand one level under the block's title.
	const tileLevel = level === 1 ? 2 : 3;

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
							desktop: 6,
						}}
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
							desktop: 5,
						}}
						offset={{ desktop: 7 }}
						className="donation-picker-choice"
					>
						<AmountPicker
							value={choice}
							onValueChange={setChoice}
						/>
						{(note || help?.title) && (
							<DonationPickerLine
								note={note}
								title={help?.title}
								text={help?.text}
								action={help?.action}
							/>
						)}
					</Column>
					<Column
						span={{
							default: 12,
							desktop: 5,
						}}
					>
						<div
							className="donation-picker-card"
							data-colorset="primary"
						>
							<GoldLines />
							{card.title && (
								<div className="donation-picker-card-head">
									{card.label && (
										<Tag
											value={card.label}
											isPill
										/>
									)}
									<Title
										value={card.title}
										size={3}
										element={`h${tileLevel}`}
									/>
									{card.text && <p className="body is-small">{card.text}</p>}
								</div>
							)}
							<MemberCard
								rank="member"
								rankLabel="Lid"
								name={card.name}
								handle={card.handle}
								favoriteAnime={card.favoriteAnime}
								visits={card.visits}
								cardToken={EXAMPLE_CARD_TOKEN}
								tier={givenTier?.id}
								dragHint={card.dragHint}
								backHint={card.backHint}
								size="m"
								isInteractive
							/>
							{givenTier && (
								<p className={`body is-caption donation-picker-edge is-${givenTier.id}`}>
									{`Extra: een ${givenTier.edge} rand om je kaart`}
								</p>
							)}
						</div>
					</Column>
					<Column
						span={{
							default: 12,
							desktop: 7,
						}}
					>
						<Columns scroll={{ default: 80 }}>
							{SUPPORTER_REWARDS.map(({ reward, tier }, index) => (
								<Column
									key={reward.picture}
									// Two wide and two narrow tiles, each row the other way round.
									span={{
										default: 12,
										tablet: 6,
										desktop: index === 0 || index === 3 ? 7 : 5,
									}}
								>
									<RewardTile
										reward={reward}
										tier={tier}
										memberName={card.name}
										isReached={givenCents >= tier.fromCents}
										level={tileLevel}
										onChoose={() => setChoice({
											...choice,
											option: tier.id,
										})}
									/>
								</Column>
							))}
						</Columns>
					</Column>
				</Columns>
			</Container>
		</Section>
	);
};

export default DonationPicker;
