'use client';

// NewsletterForm is a one-field newsletter signup: an email box and a button. The browser checks the address before it
// is sent; afterwards the form shows a thank-you message, or an error when sending failed.

// 'use client' makes this component also run in the browser: whether it is sending, sent or failed is React state.

import { useState } from 'react';

import Button from '@/materials/basics/Button/Button';
import Content from '@/materials/basics/Content/Content';
import Field from '@/materials/forms/Field/Field';
import Form from '@/materials/forms/Form/Form';
import type { FormValues } from '@/materials/forms/Form/Form';
import TextInput from '@/materials/forms/TextInput/TextInput';

export type NewsletterFormProps = {
	// The grey text in the empty email field. Defaults to 'you@example.com'.
	placeholder?: string;
	// The text on the submit button. Defaults to 'Subscribe'.
	submitLabel?: string;
	// A privacy note under the field; may contain HTML, such as a link to the privacy policy.
	privacyText?: string;
	// The message that replaces the form after signing up. Defaults to 'Thanks for subscribing!'.
	successText?: string;
	// The address the form sends { email } to as JSON. Without it a submit just shows the success message.
	endpoint?: string;
};

// Where the signup is: not sent yet, on its way, done, or failed.
type NewsletterStatus = 'idle' | 'submitting' | 'success' | 'error';

const NewsletterForm = ({
	placeholder = 'you@example.com',
	submitLabel = 'Subscribe',
	privacyText,
	successText = 'Thanks for subscribing!',
	endpoint,
}: NewsletterFormProps) => {
	const [status, setStatus] = useState<NewsletterStatus>('idle');

	const handleSubmit = async (values: FormValues) => {
		if (!endpoint) {
			setStatus('success');
			return;
		}

		setStatus('submitting');

		try {
			const response = await fetch(endpoint, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email: values.email }),
			});
			setStatus(response.ok ? 'success' : 'error');
		} catch {
			setStatus('error');
		}
	};

	if (status === 'success') {
		return (
			<div className="newsletter-form">
				{/* role="status" makes a screen reader read the thank-you out when it replaces the form. */}
				<Content
					element="p"
					className="newsletter-form-success"
					role="status"
					value={successText}
				/>
			</div>
		);
	}

	return (
		<div className="newsletter-form">
			<Form onSubmit={handleSubmit} validationMode="onBlur">
				<Field
					name="email"
					error="Please enter a valid email address."
					className="newsletter-form-field"
				>
					<div className="newsletter-form-row">
						<TextInput
							type="email"
							required
							autoComplete="email"
							placeholder={placeholder}
							aria-label="Email address"
						/>
						<Button
							type="submit"
							value={submitLabel}
							disabled={status === 'submitting'}
						/>
					</div>
				</Field>

				{/* role="alert" makes a screen reader read the error out straight away. */}
				{status === 'error' && (
					<Content
						element="p"
						className="newsletter-form-error"
						role="alert"
						value="Something went wrong. Please try again."
					/>
				)}

				{privacyText && (
					<Content
						element="p"
						className="newsletter-form-privacy"
						value={privacyText}
					/>
				)}
			</Form>
		</div>
	);
};

export default NewsletterForm;
