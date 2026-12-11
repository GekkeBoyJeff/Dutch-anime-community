# Plan: Pictionary's hint pictures from Danbooru

Branch `feature/add-danbooru-hint-pictures-migration`. Approved by the owner before it was built.

**Status.** Built: 1054 of the 1983 hints get pictures from Danbooru (5974 in all), 929 keep their wiki picture. The
review page went to the owner before the commit. The migration reaches the test project with the merge into `develop`,
and live only after the owner approves the run.

## Why

The 1751 hint pictures came from the anime's Fandom wiki, by searching the hint's English words once
(`supabase/migrations/20261207020000_add_hint_pictures.sql`). The best match is nearly always the character's page,
and its main picture is the whole character: "Gojo's blindfold" shows Gojo from head to toe at 244 px. The detail the
drawer has to draw is a few pixels. Danbooru tags its pictures on exactly such details (`blindfold`, `facial_mark`,
`pink_hair`), and a test with the community's account found a close-up of the detail first for all three Jujutsu
Kaisen hints.

## What was checked (11 December)

- The community's Danbooru account (level Member) signs in with `DANBOORU_LOGIN` and `DANBOORU_API_KEY` from `.env.local`.
- A search takes two tags plus `rating:g` (general, the safe rating); a third tag is refused. Every result of
  `<character> <detail> rating:g` was rated `g`.
- `safebooru.donmai.us` answers 403; Danbooru with `rating:g` is the safe version.
- The pictures (`cdn.donmai.us`) may be shown on another site (`cross-origin-resource-policy: cross-origin`, cached a
  year). The API may not be asked from a browser on another site (403, `same-origin`): the dashboard cannot search
  Danbooru live, so the alternatives are found once and stored.
- A character's name can match two series (`sukuna_shinmyoumaru` from Touhou beside
  `ryoumen_sukuna_(jujutsu_kaisen)`), so a character is looked up within its anime.
- The pictures are fan art: they vary (a hat, another form, another style).

## What gets built

1. **A script, run once and kept outside git** (`docs/context/danbooru/findHintPictures.mjs`, run with
   `node --env-file=.env.local`; it never prints the key). It can only produce this one migration: it reads the hints
   as two migrations left them and writes one fixed file, so it is no standing command. The migration's header says
   how the pictures were found and filtered:
   - reads the hints as the migrations left them (the seed and the wiki pictures), and the catalog's characters;
   - finds per anime its series tag (Danbooru's copyright tag, from the catalog's titles);
   - per hint, finds the character it names among the anime's characters and that character's Danbooru tag within the
     series, and the detail as a general tag (Danbooru's tag search on the hint's English words);
   - searches `<character> <detail> rating:g` (a hint without a character: `<series> <detail> rating:g`), skips posts
     with a tag from a short block list on top of the rating (blood, injury, gore, nudity, swimwear …), ranks close-ups
     first (`close-up`, `portrait`, `upper_body`, `solo`) and keeps the best ten;
   - asks at most one request a second, waits on a 429;
   - writes a review page (every anime with its hints and the chosen pictures) and the migration below. A hint with no
     good match keeps its Fandom picture.
2. **A data migration** (like the one of 7 December): per hint `picture` becomes the best Danbooru picture and a new
   key `pictures` holds the ten alternatives, only where the hint's English words are still the ones that were searched
   (a hint changed in the library since stays as it is). No new column: the hints are already a JSON list per anime.
   The owner looks at the review page before it is committed; it reaches the test project with the merge into
   `develop` and live after the owner approves.
3. **The library:** HintEditor shows a hint's stored alternatives first among the pictures to choose from ("Ander
   plaatje"), before the wiki search and "Kies een plaatje"; the choice saves as today.
4. **Security and the offline copy:** `https://cdn.donmai.us` joins `img-src` and `connect-src` in `public/.htaccess`,
   and the service worker (`src/sw.ts`) keeps Danbooru's hint pictures like the wiki's.
5. **The types and comments:** `AnimeHintEntry` gets `pictures?: string[]`; the comments that say a picture comes from
   the wiki name Danbooru too.

## Not in it

- A live search for more pictures from the dashboard (Danbooru refuses a browser on another site; it would need an
  Edge Function holding the key: a later step if the ten alternatives are not enough).
- Copying the pictures into our own bucket (Danbooru's image server keeps them and allows showing them elsewhere).

## Checks

- `npm run check`; the migration in the pull request's "database" check; a pgTAP test is not needed (no policy or
  function changes).
- The review page: the owner looks at the most played anime before the migration is committed.
- On screen, signed in, writes refused: the hint sheet and the library show the new pictures and the alternatives.

## For the owner to decide

- Fan art as a drawing reference within the community: fine?
- The block list on top of `rating:g`: the tags above, or more?
