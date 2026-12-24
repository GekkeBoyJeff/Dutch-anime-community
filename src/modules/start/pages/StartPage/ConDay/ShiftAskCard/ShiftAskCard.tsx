import { formatDate, formatTimeSpan, getDutchDay } from '@/lib/formatDates';
import { formatList } from '@/lib/formatList';
import { getFirstName } from '@/lib/getFirstName';
import Button from '@/materials/basics/Button/Button';
import Title from '@/materials/basics/Title/Title';
import AvatarStack from '@/materials/components/AvatarStack/AvatarStack';
import { useAnswerAsk, useReadAsk } from '@/modules/events/data/conDay';
import type { ConEditionBlock, ConEditionDay, LoadedConEdition, ShiftAsk } from '@/modules/events/data/conEdition';
import type { ShiftChange } from '@/modules/events/lib/calculateRoster';
import { buildStaffDay, countShortBy, getShiftChange, getStaffFace } from '@/modules/events/lib/calculateRoster';

export type ShiftAskCardProps = {
	// The con, for its roster and its staff.
	edition: LoadedConEdition;
	// The ask the viewer was asked in: still open, or filled by someone else.
	ask: ShiftAsk;
	// The block with the open place.
	block: ConEditionBlock;
	// The day it is on.
	day: ConEditionDay;
};

// The question, the word for yes and what to say after it, by what the block does to the viewer's day.
const buildQuestion = (change: ShiftChange, block: ConEditionBlock, when: string) => {
	const startsAt = formatDate(block.startsAt, 'time');
	const endsAt = formatDate(block.endsAt, 'time');

	if (change === 'longer') {
		return {
			title: `Kun je ${when} tot ${endsAt} blijven?`,
			yes: 'Ik blijf',
			done: `Je staat erin tot ${endsAt}.`,
		};
	}

	if (change === 'earlier') {
		return {
			title: `Kun je ${when} al om ${startsAt} beginnen?`,
			yes: 'Ik kom eerder',
			done: `Je staat erin vanaf ${startsAt}.`,
		};
	}

	return {
		title: `Kun je ${when} ${formatTimeSpan(block.startsAt, block.endsAt)} op de stand staan?`,
		yes: 'Ik kom',
		done: `Je staat erin, ${formatTimeSpan(block.startsAt, block.endsAt)}.`,
	};
};

/**
 * ShiftAskCard is the question to someone on the staff whether they can fill an open place in the roster, on Start on a
 * con day: dark, with who stands there already and the two answers. Once someone else said yes first, it says that it
 * is arranged, until "Oké". It saves the answer itself.
 */
const ShiftAskCard = ({
	edition,
	ask,
	block,
	day,
}: ShiftAskCardProps) => {
	const answerAsk = useAnswerAsk();
	const readAsk = useReadAsk();
	const ownId = edition.ownStaffId ?? -1;
	const asker = edition.staff.find((person) => person.memberId !== undefined && person.memberId === ask.askedBy);
	const askerName = asker ? getFirstName(asker.name) : 'Het event-team';
	const span = formatTimeSpan(block.startsAt, block.endsAt);

	if (ask.filledAt) {
		const filler = edition.staff.find((person) => person.id === ask.filledBy);
		const fillerName = filler ? getFirstName(filler.name) : 'Iemand';

		return (
			<section
				className="shift-ask-card is-arranged"
				data-colorset="light"
			>
				<p className="body is-small shift-ask-card-label">Al geregeld</p>
				<Title
					text={`${fillerName} staat er ${span}`}
					size={3}
					element="h2"
				/>
				<p className="body is-small shift-ask-card-text">{`Dat is sinds ${formatDate(ask.filledAt, 'time')} geregeld. Je hoeft niets te doen; dank je dat je keek.`}</p>
				<Button
					variant="outline"
					value="Oké"
					isWide
					isPending={readAsk.isPending}
					onClick={() => readAsk.mutate(ask.id)}
				/>
			</section>
		);
	}

	const isToday = day.day === getDutchDay(new Date());
	const question = buildQuestion(getShiftChange(ownId, day, block), block, isToday ? 'vandaag' : formatDate(day.date, 'weekday'));
	const ownDay = buildStaffDay(edition, ownId, day);
	const standing = edition.staff.filter((person) => block.staffIds.includes(person.id));
	const shortBy = countShortBy(block, edition.settings);
	const needed = shortBy > 1 ? `er moeten er nog ${shortBy} bij` : 'er moet er nog één bij';
	const isAnswering = answerAsk.isPending;

	const handleAnswer = (canHelp: boolean) => answerAsk.mutate({
		askId: ask.id,
		canHelp,
		successText: `${question.done} ${askerName} ziet het.`,
	});

	return (
		<section
			className="shift-ask-card"
			data-colorset="dark"
		>
			<p className="body is-small shift-ask-card-label">{`${askerName} zoekt iemand · ${formatDate(ask.askedAt, 'time')}`}</p>
			<Title
				text={question.title}
				size={3}
				element="h2"
			/>
			{ownDay.blocks.length > 0 && <p className="body is-small shift-ask-card-text">{`Jij staat er nu ${ownDay.text.toLowerCase()}.`}</p>}
			{standing.length > 0 && (
				<AvatarStack
					items={standing.map(getStaffFace)}
					value={`Er ${standing.length === 1 ? 'staat' : 'staan'} ${formatList(standing.map((person) => getFirstName(person.name)))}; ${needed}.`}
				/>
			)}
			{standing.length === 0 && <p className="body is-small shift-ask-card-text">Er staat nog niemand.</p>}
			<div className="shift-ask-card-actions">
				<Button
					value={question.yes}
					isPending={isAnswering && answerAsk.variables.canHelp}
					disabled={isAnswering && !answerAsk.variables.canHelp}
					onClick={() => handleAnswer(true)}
				/>
				<Button
					variant="secondary"
					value="Ik kan niet"
					isPending={isAnswering && !answerAsk.variables.canHelp}
					disabled={isAnswering && answerAsk.variables.canHelp}
					onClick={() => handleAnswer(false)}
				/>
			</div>
			<p className="body is-caption shift-ask-card-text">
				{ask.askedCount === 1 ? 'Alleen aan jou gevraagd.' : `Gevraagd aan ${ask.askedCount} mensen. Wie het eerst ja zegt, staat erin.`}
			</p>
		</section>
	);
};

export default ShiftAskCard;
