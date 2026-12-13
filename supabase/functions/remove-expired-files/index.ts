// Edge Function remove-expired-files: removes the files the nightly clean-up cannot remove itself, because SQL cannot
// delete a storage object; the Storage API can. Called with the project's secret key, by the nightly job after
// private.remove_expired_data() (migration remove_old_personal_data; the job is scheduled by a later migration). It
// removes:
// - receipts of paid or rejected claims and of costs, two years after their money year (bucket receipts);
// - banners in the folder of a member without a site account (bucket card-banners), so a forgotten member's banner does
//   not stay at its public address;
// - files of a convention's documents that no document points at any more, older than a day (bucket
//   convention-documents): their document went with its convention or its edition, which SQL cannot pass on to Storage;
// - uploads for an answer from "Berichten" that no file of an answer points at, older than a day (bucket
//   mail-answer-files): an answer that was never stored, or a file mail-sync put in Sent but could not remove.
// list_expired_files() names them, read from storage.objects, so a night that failed halfway finds the rest again. Then
// clear_removed_receipts() clears every receipt path past its period whose file is gone, also one a failed night left.
//
// Answers, as JSON { status, removed, cleared }:
//   removed   done: how many files went, and how many claims and costs lost their receipt
//   error     the database or the Storage API refused (also gives the message); the next night tries again

import { withSupabase } from 'npm:@supabase/server@1.9.2';
import type { SupabaseContext } from 'npm:@supabase/server@1.9.2';

// The client with the secret key, which the helpers below get from the handler.
type SupabaseAdmin = SupabaseContext['supabaseAdmin'];

// One file to remove, as list_expired_files() returns it.
type ExpiredFile = {
	bucket: string;
	path: string;
};

// The Storage API removes at most this many files in one call.
const FILES_PER_CALL = 1000;

// Removes the files of one bucket, a call per thousand, and returns how many went.
const removeFromBucket = async (admin: SupabaseAdmin, bucket: string, paths: string[]): Promise<number> => {
	let removed = 0;

	for (let start = 0; start < paths.length; start += FILES_PER_CALL) {
		const { data, error } = await admin.storage.from(bucket).remove(paths.slice(start, start + FILES_PER_CALL));

		if (error) {
			throw error;
		}

		removed += data.length;
	}

	return removed;
};

export default {
	// auth: 'secret': only a caller with the project's secret key gets in. That is the pg_cron job, which reads the
	// key from Vault; the browser never has it.
	fetch: withSupabase({ auth: 'secret' }, async (_req, ctx) => {
		try {
			const { data: files, error: listError } = await ctx.supabaseAdmin.rpc('list_expired_files');

			if (listError) {
				throw listError;
			}

			const expired = files as ExpiredFile[];
			const buckets = [...new Set(expired.map((file) => file.bucket))];
			let removedCount = 0;

			for (const bucket of buckets) {
				const paths = expired.filter((file) => file.bucket === bucket).map((file) => file.path);
				removedCount += await removeFromBucket(ctx.supabaseAdmin, bucket, paths);
			}

			const { data: cleared, error: clearError } = await ctx.supabaseAdmin.rpc('clear_removed_receipts');

			if (clearError) {
				throw clearError;
			}

			return Response.json({
				status: 'removed',
				removed: removedCount,
				cleared,
			});
		} catch (removeError) {
			return Response.json({ status: 'error', message: String(removeError) }, { status: 500 });
		}
	}),
};
