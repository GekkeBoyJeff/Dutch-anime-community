'use client';

// ContactForm is the "Contactformulier" block: a form that sends a message to the Oyabun under "Berichten", with the
// other ways to reach DAC beside it. It is the head of Contact, and stands again at the bottom of the page
// "Voor cons en partners".
// It runs in the browser ('use client'): the site is plain files without a server, so the form is sent from there.

import { useRef, useState } from 'react';

import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Container from '@/materials/basics/Container/Container';
import Content from '@/materials/basics/Content/Content';
import Icon from '@/materials/basics/Icon/Icon';
import Link from '@/materials/basics/Link/Link';
import Section from '@/materials/basics/Section/Section';
import type { Colorset } from '@/materials/basics/Section/Section';
import SectionHead from '@/materials/components/SectionHead/SectionHead';
import type { SectionHeadProps } from '@/materials/components/SectionHead/SectionHead';
import Field from '@/materials/forms/Field/Field';
import Form from '@/materials/forms/Form/Form';
import type { FormValues } from '@/materials/forms/Form/Form';
import Select from '@/materials/forms/Select/Select';
import type { SelectOption } from '@/materials/forms/Select/Select';
import TextArea from '@/materials/forms/TextArea/TextArea';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Database } from '@/types/database.types';

// One field of the contact form.
export type ContactFormField = {
	// What kind of field: a line of text, an e-mail address, a choice or a message of several lines.
	kind: 'text' | 'email' | 'select' | 'message';
	// The key the value is sent under: 'name'.
	name: string;
	// The label above the field: 'Naam'.
	label: string;
	// The grey text in an empty field: 'Je naam'.
	placeholder?: string;
	// For a choice: the options.
	options?: SelectOption[];
	// For a choice: the option chosen at the start.
	defaultValue?: string;
	// The form cannot be sent while this field is empty. Defaults to false.
	required?: boolean;
	// The most characters a text field or a message takes, as the database allows: 200 for the subject. Defaults to
	// no limit.
	maxLength?: number;
	// Takes the whole row from the tablet up. A text field and an e-mail field sit two to a row; a choice and a
	// message always take the whole row. Defaults to false.
	isWide?: boolean;
};

// What the form holds: its fields as data, the line about your data, and the button. The form sends itself to the
// Oyabun under Berichten, so its fields must include `name`, `email`, `topic` (a choice whose values are the topics:
// 'contact', 'cons', 'partners', 'pers', 'help_mee'), `subject` (a line of text, the title of the message in Berichten)
// and `message`. Any other field (such as Discord) goes along under its label and shows in Berichten as a row of its own.
export type ContactFormContent = {
	// The fields, in order.
	fields: ContactFormField[];
	// The line under the fields, about what happens with your data. May contain a link: 'Meer in de
	// <a href="/privacy/">privacyverklaring</a>.'.
	note?: string;
	// The text on the button: 'Verstuur'.
	submit: string;
};

// One other way to reach DAC, beside the form.
export type ContactFormContact = {
	// What it is for: 'Pers en media'.
	label: string;
	// How: 'Open een ticket in #help', 'contact@dutchanimecommunity.nl'.
	value: string;
	// Where that leads: a Discord channel, or 'mailto:…'.
	url?: string;
	// One line under it: 'Het snelst. Een yakuza helpt je, meestal dezelfde dag.'.
	note?: string;
};

export type ContactFormProps = {
	// The section's colour, one of the five colorsets. Defaults to White ('white').
	colorset?: Colorset;
	// The head (see SectionHeadProps): the word from the menu that leads to this page ('Contact'), one sentence with a
	// full stop ('Stuur ons een bericht.') and an intro under it.
	heading: SectionHeadProps;
	// The form: its fields, the line about your data and the text on the button (see ContactFormContent).
	form: ContactFormContent;
	// The other ways to reach DAC, beside the form. Defaults to none.
	items?: ContactFormContact[];
	// 1 when the form is the head of the page (an <h1> in a <header>, on Contact), 2 when it stands lower on a page as a
	// section with an <h2> (at the bottom of Voor cons en partners). The page sets it from the block's place
	// (PageBlocks). Defaults to 1.
	level?: 1 | 2;
};

type ContactFormInputProps = {
	// The field to draw, as the editor set it.
	field: ContactFormField;
};

type ContactFormContactsProps = {
	// The other ways to reach DAC.
	items: ContactFormContact[];
};

// What a message is about, as Berichten sorts on it: Contact, Cons, Partners, Pers or Help mee.
type MessageTopic = Database['public']['Enums']['message_topic'];

// Where the form is: being filled in, on its way, sent, refused, or held back by the limit per hour.
type FormState = 'idle' | 'sending' | 'sent' | 'failed' | 'limited';

// The code submit_form_message() refuses with when someone sent too many forms within the hour (HTTP 429).
const TOO_MANY_FORMS = 'PT429';

// The fields submit_form_message() takes on their own; every other field is sent in its list of extra fields.
const OWN_FIELDS = ['name', 'email', 'topic', 'subject', 'message'];

// The extra fields that were filled in, as the label and value pairs submit_form_message() stores, in the order of the
// form. An empty field is left out, so Berichten only shows what someone wrote.
const listExtraFields = (fields: ContactFormField[], values: FormValues): { label: string; value: string }[] => {
	const extra: { label: string; value: string }[] = [];

	for (const field of fields) {
		const value = String(values[field.name] ?? '').trim();

		if (!OWN_FIELDS.includes(field.name) && value) {
			extra.push({
				label: field.label,
				value,
			});
		}
	}

	return extra;
};

// One field of the form, from its data. The form keys it by its start choice, so a new start choice from the editor
// starts it again; on the site that never changes, so a visitor's own choice stays.
const ContactFormInput = ({
	field,
}: ContactFormInputProps) => {
	// For a choice: the chosen option, starting from the one the editor set.
	const [chosen, setChosen] = useState(field.defaultValue ?? null);

	return (
		<Field
			label={field.label}
			name={field.name}
		>
			{field.kind === 'select' && (
				<Select
					options={field.options}
					value={chosen}
					onValueChange={setChosen}
					placeholder={field.placeholder}
					name={field.name}
					required={field.required}
				/>
			)}
			{field.kind === 'message' && (
				<TextArea
					name={field.name}
					placeholder={field.placeholder}
					required={field.required}
					maxLength={field.maxLength}
					rows={5}
				/>
			)}
			{(field.kind === 'text' || field.kind === 'email') && (
				<TextInput
					type={field.kind}
					name={field.name}
					placeholder={field.placeholder}
					required={field.required}
					maxLength={field.maxLength}
				/>
			)}
		</Field>
	);
};

// The other ways to reach DAC, each on a hairline: what it is for, how, and one line under it.
const ContactFormContacts = ({
	items,
}: ContactFormContactsProps) => {
	return (
		<ul className="contact-form-contacts">
			{items.map((contact) => (
				<li
					key={contact.label}
					className="contact-form-contacts-item"
				>
					<p className="body is-caption contact-form-contacts-label">{contact.label}</p>
					{contact.url ? (
						<Link
							value={contact.value}
							url={contact.url}
							className="title is-h4"
						/>
					) : (
						<p className="title is-h4 contact-form-contacts-value">{contact.value}</p>
					)}
					{contact.note && (
						<p className="body is-small contact-form-contacts-note">{contact.note}</p>
					)}
				</li>
			))}
		</ul>
	);
};

const ContactForm = ({
	colorset = 'white',
	heading,
	form,
	items = [],
	level = 1,
}: ContactFormProps) => {
	const [state, setState] = useState<FormState>('idle');
	// The honeypot: a field people never see or reach, which a bot that fills in every field fills too.
	const trapRef = useRef<HTMLInputElement>(null);

	// The form goes through submit_form_message(), the only way into the database for a visitor without an account; it
	// checks the lengths and the topic itself. The publishable key may be in the browser, because Row Level Security
	// keeps every form unreadable for anyone but the Oyabun.
	const handleSubmit = async (values: FormValues) => {
		setState('sending');

		try {
			// Imported when someone sends, not at the top of the file: every page of the site is one route, and Next.js
			// gives all its client components one set of scripts, so a static import would make every page load the whole
			// Supabase client before it is ready.
			const { getSupabase } = await import('@/lib/supabase');
			const { error } = await getSupabase().rpc('submit_form_message', {
				topic: String(values.topic ?? 'contact') as MessageTopic,
				name: String(values.name ?? ''),
				email: String(values.email ?? ''),
				subject: String(values.subject ?? ''),
				message: String(values.message ?? ''),
				page: window.location.pathname,
				fields: listExtraFields(form.fields, values),
				website: trapRef.current?.value ?? '',
			});

			if (error?.code === TOO_MANY_FORMS) {
				setState('limited');
				return;
			}

			setState(error ? 'failed' : 'sent');
		} catch {
			// No connection, or no Supabase settings (Storybook): the form stays, with the line to try again.
			setState('failed');
		}
	};

	return (
		<Section
			element={level === 1 ? 'header' : 'section'}
			colorset={colorset}
			size="m"
			className="contact-form"
		>
			<Container>
				<SectionHead
					{...heading}
					level={level}
				/>

				<Columns>
					<Column
						span={{
							default: 12,
							desktop: 7,
						}}
					>
						{state === 'sent' && (
							<div
								className="contact-form-sent"
								role="status"
							>
								<Icon name="success" />
								<p className="title is-h4">Verstuurd. We antwoorden binnen een paar dagen.</p>
							</div>
						)}
						{state !== 'sent' && (
							<Form onSubmit={handleSubmit}>
								<Columns>
									{form.fields.map((field) => (
										<Column
											key={field.name}
											span={{
												default: 12,
												tablet: field.isWide || field.kind === 'select' || field.kind === 'message' ? 12 : 6,
											}}
										>
											<ContactFormInput
												key={field.defaultValue}
												field={field}
											/>
										</Column>
									))}
								</Columns>
								{/* Off screen (sr-only), hidden from screen readers (aria-hidden) and from the tab key; only a bot finds it. */}
								<div
									className="sr-only"
									aria-hidden="true"
								>
									<label>
										Laat dit veld leeg
										<input
											ref={trapRef}
											type="text"
											name="website"
											tabIndex={-1}
											autoComplete="off"
										/>
									</label>
								</div>
								{form.note && (
									<Content
										value={form.note}
										size="small"
									/>
								)}
								{state === 'limited' && (
									<p
										className="body is-small contact-form-error"
										role="alert"
									>
										Je hebt net al een bericht gestuurd. Probeer het over een uur opnieuw.
									</p>
								)}
								{state === 'failed' && (
									<p
										className="body is-small contact-form-error"
										role="alert"
									>
										Niet verstuurd. Probeer het opnieuw, of mail naar contact@dutchanimecommunity.nl.
									</p>
								)}
								<Button
									value={form.submit}
									type="submit"
									icon="arrow-right"
									disabled={state === 'sending'}
								/>
							</Form>
						)}
					</Column>

					{items.length > 0 && (
						<Column
							span={{
								default: 12,
								desktop: 4,
							}}
							offset={{
								desktop: 8,
							}}
						>
							<ContactFormContacts items={items} />
						</Column>
					)}
				</Columns>
			</Container>
		</Section>
	);
};

export default ContactForm;
