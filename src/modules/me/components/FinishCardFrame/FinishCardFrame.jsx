import { BELOW_DESKTOP_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import { DASHBOARD_URL } from '@/lib/dashboardModules';
import Button from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import StepBar from '@/materials/basics/StepBar/StepBar';
import Title from '@/materials/basics/Title/Title';
import Form from '@/materials/forms/Form/Form';
import CardStage, { STAGE_COLORSETS } from '@/modules/members/components/CardStage/CardStage';

import FinishCardExample from './FinishCardExample';

const ignoreSubmit = () => {};

/**
 * FinishCardFrame is the full screen of "Kaart afmaken", and of the question about notifications that the dashboard can
 * open with (PushQuestion): the member's card on its stage and the question of this step, beside each other from the
 * desktop width. Below it the page never scrolls: the bar on top and the buttons stay in view, a longer question slides
 * its white sheet over the foot of the card, and scrolls inside it when that is not enough. The card keeps its size
 * from step to step. Without room for both (suggestions above the keyboard, a phone on its side) it makes way for the
 * question.
 */
const FinishCardFrame = ({
	// The root class of the screen or part that draws it, so its stylesheet can style what it puts inside. Defaults to
	// none.
	className,
	// The card as it is now, with what was just filled in.
	card,
	// What stands under the card on a wide screen ("Je kaart verandert mee").
	caption,
	// An example in place of the card, for the questions about notifications. Defaults to none: the card.
	example,
	// Where they are in the steps: "Stap 2 van 4". Defaults to none: the welcome and the end are no steps.
	// note: More about this step, after a dot ("welkom terug").
	position,
	// The question ("Hoe heet je op je kaart?").
	title,
	// One or two sentences under it.
	text,
	// The step before this one. Defaults to none: no way back.
	backUrl,
	// Whether "Later" shows, which leaves the steps for Start.
	canLeave,
	// The buttons, the main one first. One of type 'submit' is pressed by Enter in the field.
	actions,
	// A line under the buttons.
	note,
	// Called by the button of type 'submit' and by Enter in the field. Defaults to none: the buttons are links or have an
	// onClick of their own.
	onSubmit = ignoreSubmit,
	// The field of this step, or what it asks about.
	children,
}) => {
	// The dashboard draws a page only in the browser, once it knows who is signed in, so the width is known at the first
	// render.
	const isWide = !useMediaQuery(BELOW_DESKTOP_QUERY);

	return (
		<main
			className={classNames('finish-card-frame', `is-${card.rank}`, example && 'has-example', className)}
			data-colorset={isWide ? 'secondary' : STAGE_COLORSETS[card.rank]}
		>
			<header className="finish-card-frame-top">
				{isWide && (
					<div className="finish-card-frame-brand">
						<Media
							variant="plain"
							src="/media/dac-logo.svg"
							alt=""
							ratio="1by1"
							size={40}
						/>
						Dutch Anime Community
					</div>
				)}
				{!isWide && backUrl && (
					<Button
						variant="secondary"
						icon="arrow-left"
						ariaLabel="Terug"
						url={backUrl}
					/>
				)}
				{!isWide && position && (
					<StepBar
						value={position.number}
						count={position.count}
					/>
				)}
				{canLeave && (
					<Button
						variant="text"
						value={isWide ? 'Later afmaken' : 'Later'}
						url={DASHBOARD_URL}
					/>
				)}
			</header>
			<div className="finish-card-frame-body">
				<CardStage
					card={card}
					caption={isWide ? caption : undefined}
				>
					{example && <FinishCardExample example={example} />}
				</CardStage>
				<section
					className="finish-card-frame-sheet"
					data-colorset="white"
				>
					<Form onSubmit={onSubmit}>
						<div className="finish-card-frame-question">
							{isWide && backUrl && (
								<Button
									variant="secondary"
									icon="arrow-left"
									ariaLabel="Terug"
									url={backUrl}
								/>
							)}
							{position && (
								<div className="finish-card-frame-position">
									<p className="body is-caption">
										{[`Stap ${position.number} van ${position.count}`, position.note].filter(Boolean).join(' · ')}
									</p>
									{isWide && (
										<StepBar
											value={position.number}
											count={position.count}
										/>
									)}
								</div>
							)}
							<Title
								value={title}
								size={isWide ? 2 : 3}
								element="h1"
							/>
							{text && <p className="body finish-card-frame-text">{text}</p>}
							{children && <div className="finish-card-frame-content">{children}</div>}
						</div>
						<div className="finish-card-frame-actions">
							{actions.map((action) => (
								<Button
									key={action.value}
									{...action}
									isWide={!isWide && action.variant !== 'text-underline'}
								/>
							))}
						</div>
						{note && <p className="body is-caption finish-card-frame-note">{note}</p>}
					</Form>
				</section>
			</div>
		</main>
	);
};

export default FinishCardFrame;
