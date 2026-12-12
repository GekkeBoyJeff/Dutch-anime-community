'use client';

// NewClaimPage is "Jij › Declaraties › Nieuw", at /dashboard/jij/declaraties/nieuw/: claiming back money you paid for
// DAC. First the photo of the receipt, then the amount and the details; the account number is optional, because the
// treasurer can also pay in cash.

import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { claimFormQuery, useSubmitClaim } from '@/data/me/ownClaims';
import type { ClaimDraft } from '@/data/me/ownClaims';
import type { MoneyEvent } from '@/data/money/moneyEvents';
import { useDashboard } from '@/hooks/useDashboard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { buildOwnClaimUrl } from '@/lib/me/buildOwnUrls';
import { GENERAL } from '@/lib/money/getCostGroup';
import { notify } from '@/lib/notify';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Card from '@/materials/components/Card/Card';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Hint from '@/materials/dashboard/Hint/Hint';
import ReceiptCamera from '@/materials/dashboard/me/ReceiptCamera/ReceiptCamera';
import Field from '@/materials/forms/Field/Field';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';
import NumberField from '@/materials/forms/NumberField/NumberField';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

// Where the camera for the receipt stands: open over the page, closed (the upload shows, with "Foto maken"), or
// unavailable (it did not start: no camera, no permission, or a browser without camera access; only the upload).
type CameraState = 'open' | 'closed' | 'unavailable';

// A receipt is a photo or a pdf of at most 10 MB, as the receipts bucket allows.
const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;

// An IBAN without spaces: two letters, two digits, then 11 to 30 letters or digits ("NL91ABNA0417164300"). The
// database checks the same.
const IBAN_PATTERN = /^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/;

const SIZE = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 });

type ReceiptCardProps = {
	// Where the camera stands: open over the page, closed, or unavailable.
	camera: CameraState;
	// Opens the camera again ("Foto maken").
	onOpenCamera: () => void;
	// Takes the photo or pdf picked in the upload.
	onFiles: (files: File[]) => void;
};

// The card before there is a receipt: "Foto maken", or why the camera did not open, and the upload of a photo or pdf.
const ReceiptCard = ({
	camera,
	onOpenCamera,
	onFiles,
}: ReceiptCardProps) => (
	<Card
		variant="outline"
		className="new-claim-form"
	>
		{camera === 'closed' && (
			<Button
				value="Foto maken"
				icon="camera"
				isWide
				onClick={onOpenCamera}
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
			onFiles={onFiles}
		/>
	</Card>
);

type ClaimFormProps = {
	// The receipt, photographed or picked.
	file: File;
	// What the form shows: what the member typed, over the form as it loaded.
	draft: ClaimDraft;
	// The events a claim can be for, after "Algemeen".
	events: MoneyEvent[];
	// The treasurer's name, or "De penningmeester" when nobody is.
	treasurer: string;
	// Shows a spinner on "Indienen" while the claim is submitted.
	isPending: boolean;
	// Takes a change to the form.
	onChange: (change: Partial<ClaimDraft>) => void;
	// Drops the receipt, to take or pick another ("Opnieuw").
	onRemoveFile: () => void;
	// Submits the claim ("Indienen").
	onSubmit: () => void;
};

// The card once there is a receipt: the amount, the receipt, what it was for and when, and the account to pay it to.
const ClaimForm = ({
	file,
	draft,
	events,
	treasurer,
	isPending,
	onChange,
	onRemoveFile,
	onSubmit,
}: ClaimFormProps) => (
	<Card
		variant="outline"
		className="new-claim-form"
	>
		<Field label="Bedrag">
			<NumberField
				isMoney
				min={0}
				value={draft.euros}
				onValueChange={(euros) => onChange({ euros })}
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
				onClick={onRemoveFile}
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
					...events.map((event) => ({
						value: String(event.id),
						label: event.name,
					})),
				]}
				value={draft.eventId}
				onValueChange={(eventId) => onChange({ eventId: eventId ?? GENERAL })}
			/>
		</Field>
		<Field label="Wat">
			<TextInput
				size="small"
				maxLength={100}
				placeholder="Treinkaartje Zaandam – Utrecht"
				value={draft.description}
				onChange={(change) => onChange({ description: change.target.value })}
			/>
		</Field>
		<Field label="Datum op de bon">
			<TextInput
				type="date"
				size="small"
				icon="calendar"
				value={draft.receiptDate}
				onChange={(change) => onChange({ receiptDate: change.target.value })}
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
					onChange={(change) => onChange({ iban: change.target.value })}
				/>
			</Field>
			<Field label="Naam op de rekening">
				<TextInput
					size="small"
					maxLength={100}
					placeholder="N. Surname"
					value={draft.accountHolder}
					onChange={(change) => onChange({ accountHolder: change.target.value })}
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
			isPending={isPending}
			onClick={onSubmit}
		/>
	</Card>
);

// On a phone the camera opens over the page; the upload of a photo or pdf is always there too. "Nieuwe foto en
// opnieuw indienen" on a rejected claim opens this form filled in from it (?opnieuw=…), as a new claim with a new
// photo.
const NewClaimPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const againParam = searchParams.get('opnieuw');
	const { own } = useDashboard();
	const form = useQuery(claimFormQuery(againParam ? Number(againParam) : undefined, own.id));
	const submit = useSubmitClaim();
	// What the member typed, over the form as it loaded: undefined until they change something.
	const [draft, setDraft] = useState<ClaimDraft>();
	const [file, setFile] = useState<File>();
	// How the camera starts: open at once on a touch screen (a phone or tablet: "a photo first"), closed on a computer,
	// where the receipt is more often a file. The dashboard shows a page only once the member has loaded in the browser,
	// so the touch screen is known when this state starts. Changing the screen later does not move the camera.
	const isTouchScreen = useMediaQuery('(pointer: coarse)');
	const [camera, setCamera] = useState<CameraState>(isTouchScreen ? 'open' : 'closed');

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

	return (
		<div className="new-claim">
			<DashboardPage
				title="Nieuwe declaratie"
				query={form}
				failedText="Het formulier is niet geladen."
			>
				{(loaded) => {
					const claimDraft = draft ?? loaded.draft;
					const treasurer = loaded.treasurerName ?? 'De penningmeester';

					const updateDraft = (change: Partial<ClaimDraft>) => setDraft({
						...claimDraft,
						...change,
					});

					const handleSubmit = () => {
						if (!file) {
							return;
						}

						const amountCents = Math.round((claimDraft.euros ?? 0) * 100);
						const iban = claimDraft.iban.replace(/\s+/g, '').toUpperCase();

						if (amountCents <= 0 || !claimDraft.description.trim() || !claimDraft.receiptDate) {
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

						submit.mutate({
							memberId: own.id,
							receipt: file,
							eventId: claimDraft.eventId === GENERAL ? null : Number(claimDraft.eventId),
							description: claimDraft.description.trim(),
							amountCents,
							receiptDate: claimDraft.receiptDate,
							iban: iban || null,
							accountHolder: iban && claimDraft.accountHolder.trim() ? claimDraft.accountHolder.trim() : null,
						}, {
							onSuccess: (id) => {
								notify({ title: `Ingediend. ${treasurer} krijgt een melding.` });
								router.push(buildOwnClaimUrl(id));
							},
						});
					};

					return (
						<>
							{!file && camera === 'open' && (
								<ReceiptCamera
									onFile={handleReceipt}
									onClose={() => setCamera('closed')}
									onUnavailable={() => setCamera('unavailable')}
								/>
							)}

							{!file && (
								<ReceiptCard
									camera={camera}
									onOpenCamera={() => setCamera('open')}
									onFiles={(files) => setFile(files[0])}
								/>
							)}

							{file && (
								<ClaimForm
									file={file}
									draft={claimDraft}
									events={loaded.events}
									treasurer={treasurer}
									isPending={submit.isPending}
									onChange={updateDraft}
									onRemoveFile={() => setFile(undefined)}
									onSubmit={handleSubmit}
								/>
							)}
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default NewClaimPage;
