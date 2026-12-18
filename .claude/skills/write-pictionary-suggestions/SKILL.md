---
name: write-pictionary-suggestions
description: Writes hint suggestions for Anime Pictionary — for the anime the library lists as not yet in the stack, up to nine short Dutch lines of what to draw (a kind and at most six words), each the anime's own recognisable thing, gathered from AniList and the anime's Fandom wiki — into one file in one fixed format, checked against the hint rules, so the library can offer them. Use when the user asks for hint suggestions for Anime Pictionary, or says hintvoorstellen, voorstellen voor Pictionary, Pictionary-hints bedenken, Pictionary-hints aanvullen.
---

# Writing hint suggestions for Anime Pictionary

A hint is what the drawer draws: a kind and a Dutch line of at most six words ("Anya met haar pinda's", Personage). An
anime enters the stack once it has three. The suggestions are a starting point: a person picks them in the library, and
nothing enters the stack unseen. This skill is the order of work and the one format, so every run gives the same kind
of suggestion.

## What a suggestion is

- **Of this anime, and no other:** its own signature thing, the first a fan thinks of, which points to this anime
  alone: a Duivelsvrucht for One Piece, a grimoire for Black Clover, the 3D-manoeuvreertuig for Attack on Titan. The
  test: would a fan name the anime from this line alone, among all anime? Something many anime have (a sword, a school,
  a dragon, a cat, a magic spell) is not a suggestion, unless it is this anime's own ("Zoro's drie zwaarden", not "Een
  zwaard"). A side character, an episode's object or a late twist is not one either.
- **Drawable:** something you can see. A name alone is not a hint: say what marks it ("Gojo met zijn blinddoek", not
  "Gojo"). A feeling, a theme or a plot point is not one either.
- **No spoiler:** nothing from after the first season's opening episodes; never an AniList tag marked as a spoiler.
- **Short Dutch:** at most six words and 60 characters, as `isHintSavable` in `src/modules/pictionary/lib/hintShape.ts` checks.
  Names stay as fans know them; the rest is Dutch ("De Survey Corps-cape", "Ryuk met een appel").
- **One of the kinds** in `HINT_KINDS` (`hintShape.ts`), with their Dutch labels.
- **Never the title,** not a word of it, and not inside a longer line: the audience has to guess the title. An anime
  named after its own thing (Death Note) gets another of its things ("Ryuk met een appel").
- **Not a copy** of a hint the anime already has, or of another suggestion for it.

## The file

`public/apps/pictionary/hint-suggestions.json`: one object, by MAL id, of at most nine suggestions per anime, best
first; `source` is where the fact came from, `anilist` or `wiki`:

```json
{
	"about": "Hint suggestions for Anime Pictionary, by MAL id; picked by a person in the library before they become hints.",
	"suggestions": {
		"50265": [
			{ "kind": "character", "text": "Anya met haar pinda's", "source": "anilist" },
			{ "kind": "object", "text": "Het pistool van Loid", "source": "wiki" }
		]
	}
}
```

A new run adds anime and replaces an anime's list only when it writes a new one for it; it never drops an anime it did
not look at.

## Steps

1. **Which anime.** The ones the library lists under "Nog zonder hints" and "Half af": `isDeckWorthy` and not
   `isInDeck` (`src/modules/pictionary/lib/animeDeck.ts`), in the catalog's order (the best known first), in a batch of at most
   50. The hints are in `pictionary_anime` of the project the stand plays on (live), read only, as
   `.claude/skills/write-migration/reference/projects.md` says ("Asking a project what it holds").
2. **The facts, per anime:**
   - AniList's GraphQL API (`https://graphql.anilist.co`, about 30 requests a minute): the main characters with their
     description, the tags that are not spoilers, and the synopsis;
   - the anime's Fandom wiki, by its host in `scripts/pictionary-wikis.json`, through the MediaWiki API
     (`/api.php?action=query&list=categorymembers`): the members of its categories for characters, locations, items,
     creatures and abilities. Without a host there, AniList alone.
   Keep a fact only with its source; write nothing the facts do not support.
3. **Write** up to nine suggestions per anime that meet "What a suggestion is", spread over the kinds where the anime
   allows it.
4. **Check** every line: it is of this anime and no other (the test above), passes `isHintSavable`, holds no word of
   the title, and repeats no hint or other suggestion. Drop what fails; never shorten a line into something else.
5. **Show the batch to the owner** (anime, suggestion, kind, source) and change what they change. The owner commits the
   file with `/commit-and-merge`.

Once runs grow, these steps can become a script on the Claude Batch API, with the owner's go-ahead; "What a suggestion
is" then stays in this file, and the script reads it as its instructions.
