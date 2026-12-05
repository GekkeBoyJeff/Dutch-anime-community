// Edge Function trigger-deploy: starts the GitHub Actions workflow that builds the static site and copies it to the
// web host (.github/workflows/deploy-directadmin.yml). The site is a static export, so a published page or post only
// reaches the site through a new build. The database calls this function after publishing (approving a page, publishing
// a post, removing a page, a partnership that ended), through private.request_deploy() in migration create_content, with
// the project's secret key. Each project builds its own site from its own branch: the test project the test site from
// develop, the live project the live one from main (DEPLOY_SITE).
//
// The workflow runs one build per site at a time and never cuts off a running one. Of the builds that wait behind it,
// GitHub keeps only the newest, and that one builds everything published so far.
//
// Answers, as JSON { status }:
//   started         GitHub accepted the request; the build runs
//   not_configured  the secrets GITHUB_DEPLOY_TOKEN / GITHUB_REPOSITORY / DEPLOY_SITE are missing (the local state);
//                   nothing started
//   error           GitHub refused (also gives its HTTP status)

import { withSupabase } from 'npm:@supabase/server@1.9.2';

// The workflow file it starts.
const WORKFLOW = 'deploy-directadmin.yml';

export default {
	// auth: 'secret': only a caller with the project's secret key gets in. That is the database, which reads the key
	// from Vault; the browser never has it, so nobody can start builds from outside.
	fetch: withSupabase({ auth: 'secret' }, async () => {
		// A fine-grained GitHub token with "Actions: write" on the repository, the repository as "owner/name", and the
		// site this project builds: 'test' or 'live', the choices of the workflow's input `site`.
		const token = Deno.env.get('GITHUB_DEPLOY_TOKEN');
		const repository = Deno.env.get('GITHUB_REPOSITORY');
		const site = Deno.env.get('DEPLOY_SITE');

		if (!token || !repository || !site) {
			return Response.json({ status: 'not_configured' });
		}

		// The test site shows develop, where merged pull requests land first; the live site shows main. Every push to
		// develop also builds the test site, so a publish must build the same branch or the test site would jump back.
		const branch = site === 'live' ? 'main' : 'develop';

		const response = await fetch(`https://api.github.com/repos/${repository}/actions/workflows/${WORKFLOW}/dispatches`, {
			method: 'POST',
			headers: {
				Accept: 'application/vnd.github+json',
				Authorization: `Bearer ${token}`,
				'X-GitHub-Api-Version': '2022-11-28',
			},
			body: JSON.stringify({
				ref: branch,
				inputs: { site },
			}),
		});

		if (!response.ok) {
			return Response.json({ status: 'error', githubStatus: response.status }, { status: 502 });
		}

		return Response.json({ status: 'started' });
	}),
};
