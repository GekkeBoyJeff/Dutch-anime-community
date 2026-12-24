import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';

import { EDITOR_SURVEY, PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyWalkthrough from './SurveyWalkthrough';

const meta: Meta<typeof SurveyWalkthrough> = {
	title: 'Dashboard/Surveys/SurveyWalkthrough',
	component: SurveyWalkthrough,
	parameters: {
		layout: 'fullscreen',
		dashboard: true,
		docs: {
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
