'use client';

// 'use client' makes this component also run in the browser: its buttons and the message field call the editor's
// handlers.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextArea from '@/materials/forms/TextArea/TextArea';

import type { PageChange, PageProblem } from './pageBlocks';
import PageDiff from './PageDiff';

// What "Ter goedkeuring" opens: first what must be fixed before the page can be sent, otherwise what changes and a word
// for the web developer, who approves it. The web developer publishes their own change the same way.

type SendDialogProps = {
	// Whether the dialog is open.
	open: boolean;
	// What is wrong or worth knowing; a blocking one keeps the version from being sent.
	problems: PageProblem[];
	// What the version changes, compared with the page on the site.
	changes: PageChange[];
	// The first name of the web developer ("Thijs").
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
	// Called when the dialog opens or closes.
	onOpenChange: (open: boolean) => void;
};

// When something red is left (a field that is too long, two sections of one colour next to each other) it lists what to
// fix, each with "Ga erheen", and sends nothing; a grey line (a hidden block) is only a note.
const SendDialog = ({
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
	onOpenChange,
}: SendDialogProps) => {
	const blocking = problems.filter((problem) => problem.isBlocking);

	if (blocking.length > 0) {
		const notes = problems.length - blocking.length;
		const fixText = blocking.length === 1 ? 'Los het rode op' : `Los de ${blocking.length} rode op`;
		const noteText = notes > 0 ? ' Het grijze is een melding.' : '';

		return (
			<Modal
				open={open}
				onOpenChange={onOpenChange}
				title="Nog niet klaar om te versturen"
				text={`${fixText}, dan kun je hem ${isPublish ? 'publiceren' : `naar ${developerName} sturen`}.${noteText}`}
				confirmLabel="Terug naar bewerken"
				cancelLabel=""
				onConfirm={() => onOpenChange(false)}
				className="send-dialog"
				content={(
					<ul className="send-dialog-rows">
						{problems.map((problem) => (
							<li
								key={problem.key}
								className={classNames('send-dialog-row', problem.isBlocking && 'is-blocking')}
							>
								<span className="send-dialog-icon">
									<Icon name={problem.isBlocking ? 'warning' : 'eye-off'} />
								</span>
								<span className="send-dialog-text">
									<span className="body">{problem.title}</span>
									<span className="body is-small">{problem.detail}</span>
								</span>
								<button
									type="button"
									className="send-dialog-go"
									onClick={() => onGoTo(problem)}
								>
									Ga erheen
									<Icon name="arrow-right" />
								</button>
							</li>
						))}
					</ul>
				)}
			/>
		);
	}

	if (isPublish) {
		return (
			<Modal
				open={open}
				onOpenChange={onOpenChange}
				title={`${pageTitle} publiceren?`}
				text={`Daarna staat het live op ${pageAddress}.`}
				confirmLabel="Publiceren"
				onConfirm={onSend}
				className="send-dialog"
				content={<PageDiff items={changes} />}
			/>
		);
	}

	return (
		<Modal
			open={open}
			onOpenChange={onOpenChange}
			title={`Naar ${developerName} sturen?`}
			text={`Tot ${developerName} het goedkeurt, blijft de pagina op de site zoals hij nu is.`}
			confirmLabel="Versturen"
			confirmIcon="send"
			onConfirm={onSend}
			className="send-dialog"
			content={(
				<div className="send-dialog-body">
					<h3 className="editor-panel-group-title">Wat er verandert</h3>
					<PageDiff items={changes} />
					<Field label={`Bericht voor ${developerName} · niet verplicht`}>
						<TextArea
							size="small"
							rows={3}
							maxLength={1000}
							value={message}
							onChange={(event) => onMessageChange(event.target.value)}
						/>
					</Field>
				</div>
			)}
		/>
	);
};

export default SendDialog;
