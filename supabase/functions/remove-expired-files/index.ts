// Edge Function remove-expired-files: removes the files the nightly clean-up cannot remove itself, because SQL cannot
// delete a storage object; the Storage API can. The nightly job calls it with the secret key, after
// private.remove_expired_data(). list_expired_files() names the files, read from storage.objects, so a night that
// failed halfway finds the rest again: receipts of paid or rejected claims and of costs two years after their money
// year, every file of the buckets card-banners and pictionary-pictures (nothing uses them any more), and files of a
// con's document or of an answer in "Berichten" that nothing points at, older than a day. Then clear_removed_receipts()
// clears every receipt path past its period whose file is gone.
//
// Answers, as JSON { status, removed, cleared }: removed (how many files went, how many claims and costs lost their
// receipt), or error (the database or the Storage API refused, with its message); the next night tries again.

import { withSupabase } from 'npm:@supabase/server@1.9.2';
import type { SupabaseContext } from 'npm:@supabase/server@1.9.2';

import { errorResponse } from '../_shared/respond.ts';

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
			return errorResponse(String(removeError));
		}
	}),
};
