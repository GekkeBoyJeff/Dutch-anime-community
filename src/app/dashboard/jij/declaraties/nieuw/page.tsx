'use client';

// 'use client' makes this page also run in the browser: it opens the camera and sends the claim from there.

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { MoneyEvent } from '@/lib/loadMoney';
import { loadMoneyEvents } from '@/lib/loadMoney';
import { resizeImage } from '@/lib/resizeImage';
import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Card from '@/materials/components/Card/Card';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import Hint from '@/materials/dashboard/Hint/Hint';
import Field from '@/materials/forms/Field/Field';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';
import NumberField from '@/materials/forms/NumberField/NumberField';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

import ReceiptCamera from './ReceiptCamera';

import './new-claim.scss';

// "Jij › Declaraties › Nieuw", at /dashboard/jij/declaraties/nieuw/: claiming back money you paid for DAC. First the
// photo of the receipt, then the amount and the details; the account number is optional, because the treasurer can
// also pay in cash.

// The form, as it is typed.
type ClaimDraft = {
	euros: number | null;
	eventId: string;
	description: string;
	receiptDate: string;
	iban: string;
	accountHolder: string;
};

// What the form needs besides the draft: the member's id (the folder of their receipts), the events and the treasurer.
type FormContext = {
	memberId: number;
	events: MoneyEvent[];
	treasurerName?: string;
};

// Where the camera for the receipt stands: open over the page, closed (the upload shows, with "Foto maken"), or
// unavailable (it did not start: no camera, no permission, or a browser without camera access; only the upload).
type CameraState = 'open' | 'closed' | 'unavailable';

// "Algemeen" in the select: a claim for no event.
const GENERAL = 'general';

// A receipt is a photo or a pdf of at most 10 MB, as the receipts bucket allows.
const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;

// An IBAN without spaces: two letters, two digits, then 11 to 30 letters or digits ("NL91ABNA0417164300"). The
// database checks the same.
const IBAN_PATTERN = /^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/;

const SIZE = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 });

const EMPTY_DRAFT: ClaimDraft = {
	euros: null,
	eventId: GENERAL,
	description: '',
	receiptDate: new Date().toLocaleDateString('sv-SE'),
	iban: '',
	accountHolder: '',
};

// Loads who is signed in, the events to pick from and the treasurer's name, and for "opnieuw indienen" the rejected
// claim to start from (only your own: RLS and the member check).
const loadForm = async (againId: number | undefined): Promise<{ context: FormContext; draft: ClaimDraft }> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		throw new Error('A new claim needs a session; the dashboard layout sends you to /login/ without one.');
	}

	const [memberResult, treasurerResult, events] = await Promise.all([
		supabase.from('members').select('id').eq('auth_user_id', session.user.id).single(),
		supabase.rpc('treasurer_name'),
		loadMoneyEvents(),
	]);

	if (memberResult.error) {
		throw memberResult.error;
	}

	const context = {
		memberId: memberResult.data.id,
		events: [...events.values()],
		treasurerName: treasurerResult.data ?? undefined,
	};

	if (againId === undefined) {
		return {
			context,
			draft: EMPTY_DRAFT,
		};
	}

	const { data: claim } = await supabase
		.from('expense_claims')
		.select('*')
		.eq('id', againId)
		.eq('member_id', context.memberId)
		.maybeSingle();

	if (!claim) {
		return {
			context,
			draft: EMPTY_DRAFT,
		};
	}

	return {
		context,
		draft: {
			euros: claim.amount_cents / 100,
			eventId: claim.event_id === null ? GENERAL : String(claim.event_id),
			description: claim.description,
			receiptDate: claim.receipt_date,
			iban: claim.iban ?? '',
			accountHolder: claim.account_holder ?? '',
		},
	};
};

// On a phone the camera opens over the page; the upload of a photo or pdf is always there too. "Nieuwe foto en
// opnieuw indienen" on a rejected claim opens this form filled in from it (?opnieuw=…), as a new claim with a new
// photo. The treasurer gets a notification from a trigger in the database.
const NewClaimPage = () => {
	const pathname = usePathname();
	const router = useRouter();
	const searchParams = useSearchParams();
	const againParam = searchParams.get('opnieuw');
	const { modules, ownModule } = useDashboard();
	const [context, setContext] = useState<FormContext>();
	const [hasFailed, setHasFailed] = useState(false);
	const [draft, setDraft] = useState<ClaimDraft>(EMPTY_DRAFT);
	const [file, setFile] = useState<File>();
	// How the camera starts: open at once on a touch screen (a phone or tablet: "a photo first"), closed on a computer,
	// where the receipt is more often a file. The dashboard shows a page only once the member has loaded in the browser,
	// so the touch screen is known when this state starts. Changing the screen later does not move the camera.
	const isTouchScreen = useMediaQuery('(pointer: coarse)');
	const [camera, setCamera] = useState<CameraState>(isTouchScreen ? 'open' : 'closed');
	const [isSending, setIsSending] = useState(false);

	useEffect(() => {
		loadForm(againParam ? Number(againParam) : undefined)
			.then((loaded) => {
				setContext(loaded.context);
				setDraft(loaded.draft);
			})
			.catch(() => setHasFailed(true));
	}, [againParam]);

	const updateDraft = (change: Partial<ClaimDraft>) => setDraft({
		...draft,
		...change,
	});

	const treasurer = context?.treasurerName ?? 'De penningmeester';

	// The camera did not start: the upload takes over, with one line on why. Kept the same between renders
	// (useCallback), because ReceiptCamera starts the camera in an effect that depends on it.
	const handleCameraUnavailable = useCallback(() => setCamera('unavailable'), []);

	// A photo from the camera or a file from the phone. The upload checks the size itself; a picked file is checked
	// here, because the receipts bucket takes at most 10 MB.
	const handleReceipt = (receipt: File) => {
		if (receipt.size > MAX_RECEIPT_BYTES) {
			notify({
				type: 'error',
				title: 'Dit bestand is groter dan 10 MB. Kies een kleinere foto of pdf.',
			});
			return;
		}

		setFile(receipt);
		setCamera('closed');
	};

	const handleSubmit = async () => {
		if (!context || !file) {
			return;
		}

		const amountCents = Math.round((draft.euros ?? 0) * 100);
		const iban = draft.iban.replace(/\s+/g, '').toUpperCase();

		if (amountCents <= 0 || !draft.description.trim() || !draft.receiptDate) {
			notify({
				type: 'error',
				title: 'Vul het bedrag, wat het was en de datum op de bon in.',
			});
			return;
		}

		if (iban && !IBAN_PATTERN.test(iban)) {
			notify({
				type: 'error',
				title: 'Dit rekeningnummer klopt niet. Laat het leeg als je het contant wilt.',
			});
			return;
		}

		setIsSending(true);
		const supabase = getSupabase();
		// The receipt goes into the member's own folder: the bucket's policy only lets them write there. A photo of it is
		// made smaller first; a PDF goes up as it is.
		const receipt = await resizeImage(file, 2000, 2000);
		const extension = receipt.name.split('.').pop()?.toLowerCase() ?? 'jpg';
		const path = `${context.memberId}/${crypto.randomUUID()}.${extension}`;
		const upload = await supabase.storage.from('receipts').upload(path, receipt, { contentType: receipt.type });

		if (upload.error) {
			setIsSending(false);
			notify({
				type: 'error',
				title: 'De foto is niet geüpload. Probeer het opnieuw.',
			});
			return;
		}

		const { data, error } = await supabase
			.from('expense_claims')
			.insert({
				event_id: draft.eventId === GENERAL ? null : Number(draft.eventId),
				description: draft.description.trim(),
				amount_cents: amountCents,
				receipt_date: draft.receiptDate,
				receipt_path: path,
				iban: iban || null,
				account_holder: iban && draft.accountHolder.trim() ? draft.accountHolder.trim() : null,
			})
			.select('id')
			.single();
		setIsSending(false);

		if (error) {
			notify({
				type: 'error',
				title: 'Niet ingediend. Probeer het opnieuw.',
			});
			return;
		}

		notify({ title: `Ingediend. ${treasurer} krijgt een melding.` });
		router.push(`/dashboard/jij/declaraties/declaratie/?id=${data.id}`);
	};

	return (
		<div className="new-claim">
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				title="Nieuwe declaratie"
			/>

			{hasFailed && <Hint text="Het formulier is niet geladen. Laad de pagina opnieuw." />}

			{context && !file && camera === 'open' && (
				<ReceiptCamera
					onFile={handleReceipt}
					onClose={() => setCamera('closed')}
					onUnavailable={handleCameraUnavailable}
				/>
			)}

			{context && !file && (
				<Card
					variant="outline"
					className="new-claim-form"
				>
					{camera === 'closed' && (
						<Button
							value="Foto maken"
							icon="camera"
							isWide
							onClick={() => setCamera('open')}
						/>
					)}
					{camera === 'unavailable' && (
						<Hint text="De camera ging niet open. Kies een foto of pdf van je bon." />
					)}
					<FileUpload
						accept="image/*,application/pdf"
						maxSize={MAX_RECEIPT_BYTES}
						label="Foto van je bon"
						description="Een foto of een pdf, hooguit 10 MB."
						buttonLabel="Kies een bestand"
						onFiles={(files) => setFile(files[0])}
					/>
				</Card>
			)}

			{context && file && (
				<Card
					variant="outline"
					className="new-claim-form"
				>
					<Field label="Bedrag">
						<NumberField
							isMoney
							min={0}
							value={draft.euros}
							onValueChange={(euros) => updateDraft({ euros })}
							size="large"
						/>
					</Field>
					<div className="new-claim-form-file">
						<span className="new-claim-form-file-icon">
							<Icon name="file" />
						</span>
						<span className="new-claim-form-file-text">
							<span className="body">{file.name}</span>
							<span className="body is-caption new-claim-form-file-sub">{`Foto van je bon · ${SIZE.format(file.size / 1024 / 1024)} MB`}</span>
						</span>
						<Button
							variant="outline"
							size="small"
							value="Opnieuw"
							onClick={() => setFile(undefined)}
						/>
					</div>
					<Field label="Waarvoor">
						<Select
							size="small"
							items={[
								{
									value: GENERAL,
									label: 'Algemeen',
								},
								...context.events.map((event) => ({
									value: String(event.id),
									label: event.name,
								})),
							]}
							value={draft.eventId}
							onValueChange={(eventId) => updateDraft({ eventId: eventId ?? GENERAL })}
						/>
					</Field>
					<Field label="Wat">
						<TextInput
							size="small"
							maxLength={100}
							placeholder="Treinkaartje Zaandam – Utrecht"
							value={draft.description}
							onChange={(change) => updateDraft({ description: change.target.value })}
						/>
					</Field>
					<Field label="Datum op de bon">
						<TextInput
							type="date"
							size="small"
							icon="calendar"
							value={draft.receiptDate}
							onChange={(change) => updateDraft({ receiptDate: change.target.value })}
						/>
					</Field>
					<div className="new-claim-form-pair">
						<Field label="Rekeningnummer">
							<TextInput
								size="small"
								maxLength={40}
								placeholder="NL00 BANK 0123 4567 89"
								autoComplete="off"
								value={draft.iban}
								onChange={(change) => updateDraft({ iban: change.target.value })}
							/>
						</Field>
						<Field label="Naam op de rekening">
							<TextInput
								size="small"
								maxLength={100}
								placeholder="N. Surname"
								value={draft.accountHolder}
								onChange={(change) => updateDraft({ accountHolder: change.target.value })}
							/>
						</Field>
					</div>
					<Hint text={`Het rekeningnummer is niet verplicht. Zonder spreek je met ${treasurer} af hoe je het krijgt.`} />
					<Hint
						icon="bell"
						text={`${treasurer} krijgt een melding. Meestal is het binnen 3 dagen betaald.`}
					/>
					<Button
						value="Indienen"
						isWide
						disabled={isSending}
						onClick={handleSubmit}
					/>
				</Card>
			)}
		</div>
	);
};

// useSearchParams needs a Suspense boundary in a static export: the page is built without an address, and reads
// ?opnieuw= in the browser.
const NewClaimPageWithSearchParams = () => (
	<Suspense>
		<NewClaimPage />
	</Suspense>
);

export default NewClaimPageWithSearchParams;
