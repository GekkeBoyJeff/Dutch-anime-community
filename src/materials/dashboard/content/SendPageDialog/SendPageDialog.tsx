// SendPageDialog is what "Ter goedkeuring" opens: first what must be fixed before the page can be sent, otherwise what
// changes and a word for the web developer, who approves it. The web developer publishes their own change the same way.

import { classNames } from '@/lib/classNames';
import type { PageChange } from '@/lib/content/pageChanges';
import type { PageProblem } from '@/lib/content/pageProblems';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';
import PageDiff from '@/materials/dashboard/content/PageDiff/PageDiff';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

export type SendPageDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// What is wrong or worth knowing; a blocking one keeps the version from being sent.
	problems: PageProblem[];
	// What the version changes, compared with the page on the site.
	changes: PageChange[];
	// The first name of the web developer, who approves the page.
	developerName: string;
	// Whether the viewer is the web developer, who publishes their own change instead of sending it.
	isPublish: boolean;
	// The title of the page, in the question "… publiceren?".
	pageTitle: string;
	// The address the page goes live on, in the line under that question.
	pageAddress: string;
	// The word for the web developer.
	message: string;
	// Called with the word as it is typed.
	onMessageChange: (message: string) => void;
	// Called by "Ga erheen" with the problem to go to.
	onGoTo: (problem: PageProblem) => void;
	// Called by "Versturen" or "Publiceren".
	onSend: () => void;
	// Called when it closes.
	onClose: () => void;
};

// The line under "Nog niet klaar om te versturen": how many red things to fix first, and that a grey one is only a note.
const formatNotReadyText = (blockingCount: number, noteCount: number, isPublish: boolean, developerName: string): string => {
	const fixText = blockingCount === 1 ? 'Los het rode op' : `Los de ${blockingCount} rode op`;
	const stepText = isPublish ? 'publiceren' : `naar ${developerName} sturen`;
	const noteText = noteCount > 0 ? ' Het grijze is een melding.' : '';

	return `${fixText}, dan kun je hem ${stepText}.${noteText}`;
};

type PageProblemListProps = {
	// What is wrong (red) or worth knowing (grey).
	items: PageProblem[];
	// Called by "Ga erheen" with the problem to go to.
	onGoTo: (problem: PageProblem) => void;
};

// One row per problem: a warning or a crossed-out eye, what it is and where, and "Ga erheen".
const PageProblemList = ({
	items,
	onGoTo,
}: PageProblemListProps) => {
	return (
		<ul className="send-page-dialog-rows">
			{items.map((problem) => (
				<li
					key={problem.key}
					className={classNames('send-page-dialog-row', problem.isBlocking && 'is-blocking')}
				>
					<IconMark
						icon={problem.isBlocking ? 'warning' : 'eye-off'}
						size="s"
						tone={problem.isBlocking ? 'red' : 'muted'}
						shape="square"
					/>
					<span className="send-page-dialog-text">
						<span className="body">{problem.title}</span>
						<span className="body is-small">{problem.detail}</span>
					</span>
					<Interactive onClick={() => onGoTo(problem)}>
						Ga erheen
						<Icon name="arrow-right" />
					</Interactive>
				</li>
			))}
		</ul>
	);
};

// When something red is left (a field that is too long, two sections of one colour next to each other) it lists what to
// fix, each with "Ga erheen", and sends nothing; a grey line (a hidden block) is only a note.
const SendPageDialog = ({
	open,
	problems,
	changes,
	developerName,
	isPublish,
	pageTitle,
	pageAddress,
	message,
	onMessageChange,
	onGoTo,
	onSend,
	onClose,
}: SendPageDialogProps) => {
	const blocking = problems.filter((problem) => problem.isBlocking);

	if (blocking.length > 0) {
		return (
			<Modal
				open={open}
				onClose={onClose}
				title="Nog niet klaar om te versturen"
				text={formatNotReadyText(blocking.length, problems.length - blocking.length, isPublish, developerName)}
				confirmLabel="Terug naar bewerken"
				cancelLabel=""
				onConfirm={onClose}
				className="send-page-dialog"
			>
				<PageProblemList
					items={problems}
					onGoTo={onGoTo}
				/>
			</Modal>
		);
	}

	if (isPublish) {
		return (
			<Modal
				open={open}
				onClose={onClose}
				title={`${pageTitle} publiceren?`}
				text={`Daarna staat het live op ${pageAddress}.`}
				confirmLabel="Publiceren"
				onConfirm={onSend}
				className="send-page-dialog"
			>
				<PageDiff items={changes} />
			</Modal>
		);
	}

	return (
		<Modal
			open={open}
			onClose={onClose}
			title={`Naar ${developerName} sturen?`}
			text={`Tot ${developerName} het goedkeurt, blijft de pagina op de site zoals hij nu is.`}
			confirmLabel="Versturen"
			confirmIcon="send"
			onConfirm={onSend}
			className="send-page-dialog"
		>
			<Title
				text="Wat er verandert"
				size="caption-caps"
				element="h3"
			/>
			<PageDiff items={changes} />
			<Field label={`Bericht voor ${developerName} · niet verplicht`}>
				<TextArea
					rows={3}
					maxLength={1000}
					value={message}
					onChange={(event) => onMessageChange(event.target.value)}
				/>
			</Field>
		</Modal>
	);
};

export default SendPageDialog;
