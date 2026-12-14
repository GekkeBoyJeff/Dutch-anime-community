// Storybook stories for SurveyWalkthrough: "Doorlopen" of the editor's draft after a con, at its start (Default); on the
// second page after Ja, with a 2 that opens "Wat kan beter?" (SecondPage); and after Nee, which skips the second page,
// sent, at its end, which says nothing was kept (Sent). No request is answered, so a send that tried to keep the answers
// would fail. Pick the phone in the toolbar for the fill-in over the whole screen.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';

import { EDITOR_SURVEY } from '@/materials/dashboard/surveys/SurveyEditorPage/SurveyEditorPage.stories';
import { PAGES } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyWalkthrough from './SurveyWalkthrough';

const meta: Meta<typeof SurveyWalkthrough> = {
	title: 'Dashboard/Surveys/SurveyWalkthrough',
	component: SurveyWalkthrough,
	parameters: {
		layout: 'fullscreen',
		dashboard: true,
		docs: {
			description: {
				component: '"Doorlopen": a survey draft filled in the way a member gets it, over its editor, without keeping the answers. A bar says so and starts again or stops, the steps show the page the member is on and the pages their answers so far skip, and the fill-in itself stands in a phone; on a phone it fills the screen.',
			},
			story: {
				inline: false,
				height: '56rem',
			},
		},
	},
	args: {
		survey: EDITOR_SURVEY,
		pages: PAGES,
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyWalkthrough>;

export const Default: Story = {};

export const SecondPage: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Beginnen' }));
		await userEvent.click(canvas.getByRole('radio', { name: 'Ja' }));
		await userEvent.click(canvas.getByRole('button', { name: 'Volgende' }));
		await userEvent.click(canvas.getByRole('radio', { name: '2' }));
		await userEvent.type(canvas.getByRole('textbox', { name: 'Wat kan beter?' }), 'Meer plek om te zitten');
		await userEvent.click(canvas.getByRole('checkbox', { name: 'De fotobooth' }));
		await userEvent.click(canvas.getByRole('checkbox', { name: 'Pictionary' }));
		await expect(canvas.getByText('Pagina 2 van 3 · anoniem')).toBeVisible();
	},
};

export const Sent: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Beginnen' }));
		await userEvent.click(canvas.getByRole('radio', { name: 'Nee' }));
		await userEvent.click(canvas.getByRole('button', { name: 'Volgende' }));
		await expect(canvas.getByText('Pagina 2 van 2 · anoniem')).toBeVisible();
		await userEvent.click(canvas.getByRole('radio', { name: 'Ja' }));
		await userEvent.click(canvas.getByRole('button', { name: 'Versturen' }));
		await expect(canvas.getByText('Zo eindigt de enquête voor een lid. Er is niets bewaard.')).toBeVisible();
	},
};
