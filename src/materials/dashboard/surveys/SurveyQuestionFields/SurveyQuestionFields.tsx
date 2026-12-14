// SurveyQuestionFields is one question of a survey draft as it is changed: its title, its choices or its scale with the
// words at the ends, the settings of its kind, its kind and whether it is required, and the follow-up questions under
// its answers. The canvas opens it on the question's card; the list on a phone opens it in a sheet.

import { classNames } from '@/lib/classNames';
import type { SurveyAnswersMove } from '@/lib/surveys/changeSurveyPages';
import { describeSurveyAnswers } from '@/lib/surveys/describeSurveyCondition';
import { changeQuestionKind, getQuestionKind, QUESTION_KINDS, startFollowUp } from '@/lib/surveys/questionKinds';
import { DEFAULT_SCALE_MAX, listSurveyAnswers, OTHER_ANSWER } from '@/lib/surveys/surveyPages';
import type { SurveyAsked, SurveyFollowUp, SurveyQuestion, SurveyQuestionKind, SurveyShowWhen } from '@/lib/surveys/surveyPages';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Menu from '@/materials/components/Menu/Menu';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import SurveyQuestionNumber from '@/materials/dashboard/surveys/SurveyQuestionNumber/SurveyQuestionNumber';
import Field from '@/materials/forms/Field/Field';
import NumberField from '@/materials/forms/NumberField/NumberField';
import Select from '@/materials/forms/Select/Select';
import type { SelectOption } from '@/materials/forms/Select/Select';
import Switch from '@/materials/forms/Switch/Switch';
import TextInput from '@/materials/forms/TextInput/TextInput';

// What the fields hand back on every change.
export type SurveyQuestionChange = {
	// The question after the change, with its follow-up questions.
	question: SurveyQuestion;
	// The field it was made in ("title", "follow-up <key>:items.2"): typing in one field is one step for "Ongedaan
	// maken".
	field: string;
	// When choices or scores were added or taken away: whose answers moved, and where each went. Defaults to none.
	moved?: SurveyAnswersMove;
};

export type SurveyQuestionFieldsProps = {
	// The question, with its follow-up questions.
	question: SurveyQuestion;
	// Its number in the survey.
	number: number;
	// The items of its ⋯ menu: moving it and taking it away.
	menuItems: MenuItem[];
	// Called on every change.
	onChange: (change: SurveyQuestionChange) => void;
};

// Where each old place of an answer goes after a change: a new place, or undefined when the answer is gone.
type SurveyToPlace = SurveyAnswersMove['toPlace'];

// What the parts below hand up: the fields that change, the field it was made in, and where the answers went.
type SurveyAskedChange = (patch: Partial<SurveyQuestion>, field: string, toPlace?: SurveyToPlace) => void;

// The longest open answer the database takes, and the one it allows without a limit set.
const MAX_LENGTH = 2000;

// The fewest choices a question with a list of them may have.
const MIN_CHOICES = 2;

// One kind in the select under a question; a score once per scale ("Cijfer · 1 tot 5"), so the scale is chosen there.
type SurveyKindChoice = SelectOption & {
	kind: SurveyQuestionKind;
	scaleMax?: 5 | 10;
};

const SCALES: (5 | 10)[] = [5, 10];

const KIND_CHOICES: SurveyKindChoice[] = QUESTION_KINDS.flatMap((details): SurveyKindChoice[] => {
	if (details.kind !== 'rating') {
		return [
			{
				value: details.kind,
				label: details.label,
				icon: details.icon,
				kind: details.kind,
			},
		];
	}

	return SCALES.map((scaleMax) => ({
		value: `rating-${scaleMax}`,
		label: `${details.label} · 1 tot ${scaleMax}`,
		icon: details.icon,
		kind: details.kind,
		scaleMax,
	}));
});

// The answers after the one taken away move one place up.
const moveAfterRemoved = (removed: number): SurveyToPlace => (place) => {
	if (place === removed) {
		return undefined;
	}

	return place > removed ? place - 1 : place;
};

// "Iets anders" moves one place on when a choice is added before it.
const moveOtherOn = (otherPlace: number): SurveyToPlace => (place) => (place === otherPlace ? place + 1 : place);

// The answer at one place is gone, such as "Iets anders" when it is switched off.
const dropPlace = (gone: number): SurveyToPlace => (place) => (place === gone ? undefined : place);

// A score that gets a shorter scale keeps the scores it still has.
const keepUpTo = (max: number): SurveyToPlace => (place) => (place <= max ? place : undefined);

// Where the scores go when a score gets another scale; nothing moves for any other change of kind.
const getScaleMove = (asked: SurveyAsked, kind: SurveyQuestionKind, scaleMax: 5 | 10 = DEFAULT_SCALE_MAX): SurveyToPlace | undefined => {
	if (asked.kind !== 'rating' || kind !== 'rating') {
		return undefined;
	}

	return keepUpTo(scaleMax);
};

type SurveyAnswerPartProps = {
	// The question or follow-up question whose answers these are.
	question: SurveyAsked;
	// Called with what changed.
	onChange: SurveyAskedChange;
};

// The choices of one choice, more choices or a list: a field for each, with a cross to take it away (never below two),
// "Iets anders" after them when it is on, and "Keuze" to add one. A choice is known by its place, because an answer is
// stored as the place of its choice, so the place is its key.
const SurveyChoiceFields = ({
	question,
	onChange,
}: SurveyAnswerPartProps) => {
	const { items } = question;

	const handleAdd = () => onChange({ items: [...items, ''] }, 'items', question.hasOther ? moveOtherOn(items.length) : undefined);

	return (
		<div className="survey-question-fields-choices">
			{items.map((item, place) => (
				<div
					key={place}
					className="survey-question-fields-choice"
				>
					<TextInput
						size="compact"
						aria-label={`Keuze ${place + 1}`}
						placeholder={`Keuze ${place + 1}`}
						maxLength={100}
						value={item}
						onChange={(change) => onChange({ items: items.with(place, change.target.value) }, `items.${place}`)}
					/>
					<Button
						variant="text"
						icon="close"
						ariaLabel={`Keuze ${place + 1} weghalen`}
						disabled={items.length <= MIN_CHOICES}
						onClick={() => onChange({ items: items.toSpliced(place, 1) }, 'items', moveAfterRemoved(place))}
					/>
				</div>
			))}
			{question.hasOther && (
				<span className="body is-small survey-question-fields-other">{OTHER_ANSWER}</span>
			)}
			<Button
				variant="text"
				icon="plus"
				value="Keuze"
				onClick={handleAdd}
			/>
		</div>
	);
};

// The two words of a yes-or-no question, "Ja" and "Nee" unless the editor types others ("Ja, graag").
const SurveyPairFields = ({
	question,
	onChange,
}: SurveyAnswerPartProps) => (
	<div className="survey-question-fields-pair">
		<TextInput
			size="compact"
			aria-label="Woord voor ja"
			placeholder="Ja"
			maxLength={100}
			value={question.items[0] ?? ''}
			onChange={(change) => onChange({ items: question.items.with(0, change.target.value) }, 'items.0')}
		/>
		<TextInput
			size="compact"
			aria-label="Woord voor nee"
			placeholder="Nee"
			maxLength={100}
			value={question.items[1] ?? ''}
			onChange={(change) => onChange({ items: question.items.with(1, change.target.value) }, 'items.1')}
		/>
	</div>
);

type SurveyScaleFieldsProps = SurveyAnswerPartProps & {
	// The scores that open a follow-up question, marked on the scale.
	markedValues: number[];
};

// A score: its scale, with the scores that open a follow-up question marked, and the words at its two ends ("Niks
// aan", "Geweldig").
const SurveyScaleFields = ({
	question,
	markedValues,
	onChange,
}: SurveyScaleFieldsProps) => {
	const scaleMax = question.scaleMax ?? DEFAULT_SCALE_MAX;

	return (
		<div className="survey-question-fields-scale">
			<div className="survey-question-fields-scores">
				{listSurveyAnswers(question).map((answer) => (
					<span
						key={answer.place}
						className={classNames('survey-question-fields-score', markedValues.includes(answer.place) && 'is-chosen')}
					>
						{answer.word}
					</span>
				))}
			</div>
			<div className="survey-question-fields-ends">
				<TextInput
					variant="plain"
					size="compact"
					aria-label="Woord bij 1"
					placeholder="Woord bij 1"
					maxLength={40}
					value={question.lowLabel ?? ''}
					onChange={(change) => onChange({ lowLabel: change.target.value || undefined }, 'lowLabel')}
				/>
				<TextInput
					variant="plain"
					size="compact"
					className="survey-question-fields-high"
					aria-label={`Woord bij ${scaleMax}`}
					placeholder={`Woord bij ${scaleMax}`}
					maxLength={40}
					value={question.highLabel ?? ''}
					onChange={(change) => onChange({ highLabel: change.target.value || undefined }, 'highLabel')}
				/>
			</div>
		</div>
	);
};

// An open question: one line or a box of several lines, and how many characters it takes.
const SurveyLengthFields = ({
	question,
	onChange,
}: SurveyAnswerPartProps) => (
	<div className="survey-question-fields-length">
		<SegmentedControl
			ariaLabel="Lengte van het antwoord"
			size="compact"
			value={question.isLong ? 'long' : 'short'}
			items={[
				{
					value: 'short',
					label: 'Kort',
				},
				{
					value: 'long',
					label: 'Lang',
				},
			]}
			onValueChange={(length) => onChange({ isLong: length === 'long' }, 'isLong')}
		/>
		<Field label="Hoeveel tekens">
			<NumberField
				size="compact"
				min={1}
				max={MAX_LENGTH}
				value={question.maxLength ?? MAX_LENGTH}
				onValueChange={(maxLength) => onChange({ maxLength: maxLength ?? undefined }, 'maxLength')}
			/>
		</Field>
	</div>
);

// The switches and numbers of a kind with choices: "Iets anders" as an answer, the order shuffled, how many may be
// ticked, and a search above a list.
const SurveySettingFields = ({
	question,
	onChange,
}: SurveyAnswerPartProps) => {
	const { settings } = getQuestionKind(question.kind);
	const answerCount = listSurveyAnswers(question).length;

	return (
		<>
			{settings.includes('hasOther') && (
				<Switch
					size="compact"
					label="Iets anders als antwoord"
					checked={question.hasOther ?? false}
					onCheckedChange={(hasOther) => onChange({ hasOther }, 'hasOther', hasOther ? undefined : dropPlace(question.items.length))}
				/>
			)}
			{settings.includes('isShuffled') && (
				<Switch
					size="compact"
					label="Volgorde husselen"
					checked={question.isShuffled ?? false}
					onCheckedChange={(isShuffled) => onChange({ isShuffled }, 'isShuffled')}
				/>
			)}
			{settings.includes('maxChoices') && (
				<Field
					label="Hooguit aan te vinken"
					description="Leeg: zoveel als je wilt."
				>
					<NumberField
						size="compact"
						min={1}
						max={answerCount}
						value={question.maxChoices ?? null}
						onValueChange={(maxChoices) => onChange({ maxChoices: maxChoices ?? undefined }, 'maxChoices')}
					/>
				</Field>
			)}
			{settings.includes('hasSearch') && (
				<Switch
					size="compact"
					label="Zoeken in de lijst"
					description="Handig vanaf 8 antwoorden."
					checked={question.hasSearch ?? false}
					onCheckedChange={(hasSearch) => onChange({ hasSearch }, 'hasSearch')}
				/>
			)}
		</>
	);
};

type SurveyAnswerFieldsProps = SurveyAnswerPartProps & {
	// The scores that open a follow-up question, marked on a scale. Defaults to none.
	markedValues?: number[];
};

// The answers of a question as its kind writes them, then the settings of its kind.
const SurveyAnswerFields = ({
	question,
	markedValues = [],
	onChange,
}: SurveyAnswerFieldsProps) => {
	const { choices } = getQuestionKind(question.kind);

	return (
		<>
			{choices === 'list' && (
				<SurveyChoiceFields
					question={question}
					onChange={onChange}
				/>
			)}
			{choices === 'pair' && (
				<SurveyPairFields
					question={question}
					onChange={onChange}
				/>
			)}
			{question.kind === 'rating' && (
				<SurveyScaleFields
					question={question}
					markedValues={markedValues}
					onChange={onChange}
				/>
			)}
			{question.kind === 'open' && (
				<SurveyLengthFields
					question={question}
					onChange={onChange}
				/>
			)}
			<SurveySettingFields
				question={question}
				onChange={onChange}
			/>
		</>
	);
};

type SurveyKindSelectProps = {
	// The question or follow-up question whose kind it is.
	question: SurveyAsked;
	// Called with the kind picked, and for a score its scale.
	onKindChange: (kind: SurveyQuestionKind, scaleMax?: 5 | 10) => void;
};

// The kind of a question, with its icon; a score with its scale.
const SurveyKindSelect = ({
	question,
	onKindChange,
}: SurveyKindSelectProps) => (
	<Select
		size="compact"
		ariaLabel="Soort vraag"
		items={KIND_CHOICES}
		value={question.kind === 'rating' ? `rating-${question.scaleMax ?? DEFAULT_SCALE_MAX}` : question.kind}
		onValueChange={(value) => {
			const choice = KIND_CHOICES.find((each) => each.value === value);

			if (choice) {
				onKindChange(choice.kind, choice.scaleMax);
			}
		}}
	/>
);

type SurveyShowWhenMenuProps = {
	// The question the follow-up question hangs under.
	parent: SurveyQuestion;
	// When the follow-up question shows.
	showWhen: SurveyShowWhen;
	// Called with when it shows after a change.
	onChange: (showWhen: SurveyShowWhen) => void;
};

// When a follow-up question shows: under an open question when it is filled in or left empty; under any other question
// at one or more of its answers ("1 of 2"), ticked in a menu that stays open. The last answer stays ticked.
const SurveyShowWhenMenu = ({
	parent,
	showWhen,
	onChange,
}: SurveyShowWhenMenuProps) => {
	if (parent.kind === 'open') {
		const value = showWhen.operator === 'empty' ? 'leeg' : 'ingevuld';

		return (
			<Menu
				value={value}
				items={[
					{ label: 'ingevuld' },
					{ label: 'leeg' },
				]}
				onValueChange={(label) => onChange({
					operator: label === 'leeg' ? 'empty' : 'filled',
					values: [],
				})}
			>
				<Button
					variant="outline"
					size="compact"
					value={value}
					icon="chevron-down"
					iconPosition="end"
				/>
			</Menu>
		);
	}

	const handleToggle = (place: number) => {
		const isTicked = showWhen.values.includes(place);

		if (isTicked && showWhen.values.length === 1) {
			return;
		}

		const values = isTicked ? showWhen.values.filter((value) => value !== place) : [...showWhen.values, place];

		onChange({
			operator: 'is',
			values: values.toSorted((first, second) => first - second),
		});
	};

	return (
		<Menu
			items={listSurveyAnswers(parent).map((answer) => ({
				label: answer.word,
				checked: showWhen.values.includes(answer.place),
				onClick: () => handleToggle(answer.place),
			}))}
		>
			<Button
				variant="outline"
				size="compact"
				value={describeSurveyAnswers(parent, showWhen.values) || 'Kies een antwoord'}
				icon="chevron-down"
				iconPosition="end"
			/>
		</Menu>
	);
};

type SurveyFollowUpFieldsProps = {
	// The question it hangs under.
	parent: SurveyQuestion;
	// The follow-up question.
	followUp: SurveyFollowUp;
	// Called with the follow-up question after a change, the field it was in, and where its answers went.
	onChange: (followUp: SurveyFollowUp, field: string, toPlace?: SurveyToPlace) => void;
	// Called by the cross: takes the follow-up question away.
	onRemove: () => void;
};

// One follow-up question: at which answer it shows, its title, its answers and settings, its kind and whether it is
// required when it shows.
const SurveyFollowUpFields = ({
	parent,
	followUp,
	onChange,
	onRemove,
}: SurveyFollowUpFieldsProps) => {
	const handleChange: SurveyAskedChange = (patch, field, toPlace) => onChange({
		...followUp,
		...patch,
	}, field, toPlace);

	return (
		<div className="survey-question-fields-follow-up">
			<div className="survey-question-fields-follow-up-head">
				<Icon name="branch" />
				<span className="survey-question-fields-follow-up-label">Vervolgvraag</span>
				<Button
					variant="text"
					icon="close"
					ariaLabel="Vervolgvraag weghalen"
					onClick={onRemove}
				/>
			</div>
			<div className="survey-question-fields-follow-up-when">
				<span className="body is-small">{parent.kind === 'open' ? 'Als' : 'Bij'}</span>
				<SurveyShowWhenMenu
					parent={parent}
					showWhen={followUp.showWhen}
					onChange={(showWhen) => onChange({
						...followUp,
						showWhen,
					}, 'showWhen')}
				/>
			</div>
			<TextInput
				size="compact"
				aria-label="Vervolgvraag"
				placeholder="Je vervolgvraag"
				maxLength={200}
				value={followUp.title}
				onChange={(change) => handleChange({ title: change.target.value }, 'title')}
			/>
			<SurveyAnswerFields
				question={followUp}
				onChange={handleChange}
			/>
			<div className="survey-question-fields-foot">
				<SurveyKindSelect
					question={followUp}
					onKindChange={(kind, scaleMax) => onChange(changeQuestionKind(followUp, kind, scaleMax), 'kind', getScaleMove(followUp, kind, scaleMax))}
				/>
				<Switch
					size="compact"
					label="Verplicht"
					checked={followUp.isRequired}
					onCheckedChange={(isRequired) => handleChange({ isRequired }, 'isRequired')}
				/>
			</div>
		</div>
	);
};

// Every change is handed up at once, as the whole question, so the editor saves it and can take it back.
const SurveyQuestionFields = ({
	question,
	number,
	menuItems,
	onChange,
}: SurveyQuestionFieldsProps) => {
	const { answerWord } = getQuestionKind(question.kind);
	const followUpValues = question.followUps.flatMap((followUp) => followUp.showWhen.values);

	const handleChange: SurveyAskedChange = (patch, field, toPlace) => onChange({
		question: {
			...question,
			...patch,
		},
		field,
		moved: toPlace && {
			key: question.key,
			toPlace,
		},
	});

	const handleFollowUpChange = (place: number, followUp: SurveyFollowUp, field: string, toPlace?: SurveyToPlace) => onChange({
		question: {
			...question,
			followUps: question.followUps.with(place, followUp),
		},
		field: `follow-up ${followUp.key}:${field}`,
		moved: toPlace && {
			key: followUp.key,
			toPlace,
		},
	});

	const handleKindChange = (kind: SurveyQuestionKind, scaleMax?: 5 | 10) => {
		const toPlace = getScaleMove(question, kind, scaleMax);

		onChange({
			question: changeQuestionKind(question, kind, scaleMax),
			field: 'kind',
			moved: toPlace && {
				key: question.key,
				toPlace,
			},
		});
	};

	return (
		<div className="survey-question-fields">
			<div className="survey-question-fields-head">
				<SurveyQuestionNumber
					value={number}
					kind={question.kind}
				/>
				<TextInput
					variant="plain"
					size="small"
					aria-label={`Vraag ${number}`}
					placeholder="Je vraag"
					maxLength={200}
					value={question.title}
					onChange={(change) => handleChange({ title: change.target.value }, 'title')}
				/>
			</div>
			<SurveyAnswerFields
				question={question}
				markedValues={followUpValues}
				onChange={handleChange}
			/>
			{question.followUps.map((followUp, place) => (
				<SurveyFollowUpFields
					key={followUp.key}
					parent={question}
					followUp={followUp}
					onChange={(changed, field, toPlace) => handleFollowUpChange(place, changed, field, toPlace)}
					onRemove={() => handleChange({ followUps: question.followUps.toSpliced(place, 1) }, 'followUps')}
				/>
			))}
			<Button
				variant="text"
				icon="plus"
				value={question.followUps.length === 0 ? 'Vervolgvraag' : `Vervolgvraag bij een ander ${answerWord}`}
				onClick={() => handleChange({ followUps: [...question.followUps, startFollowUp(question, crypto.randomUUID())] }, 'followUps')}
			/>
			<div className="survey-question-fields-foot">
				<SurveyKindSelect
					question={question}
					onKindChange={handleKindChange}
				/>
				<Switch
					size="compact"
					label="Verplicht"
					checked={question.isRequired}
					onCheckedChange={(isRequired) => handleChange({ isRequired }, 'isRequired')}
				/>
				<Menu items={menuItems}>
					<Button
						variant="text"
						size="compact"
						icon="dots"
						ariaLabel={`Meer voor vraag ${number}`}
					/>
				</Menu>
			</div>
		</div>
	);
};

export default SurveyQuestionFields;
