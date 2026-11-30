# Plan: de codebase begrijpelijk voor een junior

Versie 4, 24 nov 2026. **Wacht op akkoord van Jeffrey; daarna voert Claude het fase voor fase uit.**
Onderzoek: zeven leesagenten (structuur, grote bestanden, paginabouwer, en per laag "de betekenis van een component"),
plus metingen: welke props echte code meegeeft (143 componenten), welke props de opgeslagen pagina's gebruiken
(testproject = de JSON in de repo; live heeft nog geen enkele migratie).

## 0. In het kort

Wie het project nooit zag, junior incluis, vindt elk stuk code in één keer, ziet aan een component waar het voor is,
en kan iets veranderen zonder op vijf plekken te zoeken. Het probleem zit niet in elke regel (op regelniveau is de code
meestal netjes) maar in vijf dingen:

1. **Componenten deden meer dan hun naam belooft.** Media (19 props) toont ook Amelia per kleur voor een event zonder
   foto, een videonaam en -lengte, wie de foto maakte, en een logo zonder lijst. PageHeader is vier blokken achter een
   schakelaar. Formuliervelden hebben elk een eigen label-systeem naast Field. Van de 143 componenten zijn er 18 door
   niets gebruikt, 9 geen echt component (alleen een HTML-element met een class), en dragen ~40 andere props, varianten
   of standaardteksten die niemand gebruikt.
2. **Waar code staat**: 43 gedeelde bestanden zitten verstopt in routemappen; de site importeert uit de dashboardeditor.
3. **De paginabouwer**: één contentblok raakt 6–8 plekken (generator, gegenereerd bestand van 6403 regels, woordenlijst
   van 1439 regels, databasekopie per veld).
4. **Comments en namen**: 136 verwijzingen naar borden en besluitcodes, 115 bestanden zonder kopcomment, beeldspraak,
   functienamen als `standingOf`, types als `Loaded`, `Part`, `Draft`.
5. **Testdata op drie plekken** (seed.sql, src/content, `PAGE_SOURCE`), overbodig door het testproject.

**Live is leeg** (geen enkele migratie toegepast sinds de schone start). Er staan nergens echte pagina's: props en
bloknamen hernoemen of weghalen kost alleen het bijwerken van de testdata. Dat maakt dit het goedkoopste moment.

Volgorde: opruimen wat weggaat → verplaatsen → de paginabouwer → componenten terug naar hun betekenis → dubbele code →
namen → comments → de kaart. Namen en comments komen pas als de code op zijn eindplek staat en zijn eindvorm heeft.

## 1. Klaar betekent

| Doel | Meetbaar |
| --- | --- |
| Elk component doet wat zijn naam belooft | geen prop, variant of standaardtekst die niemand gebruikt; geen domeinkennis in basics; elk component in één zin uit te leggen |
| Gedeelde code op een vaste plek | `npm run check` faalt op elke import van `@/app/…` (één ESLint-regel); 0 overtredingen |
| Elk component heeft een story | elke map in `src/materials` heeft `<Naam>.stories.tsx` met alleen data (nu: 143 van 143), en geen thema- of toestand-stories |
| Een helper legt zichzelf uit | elk bestand in `src/lib`, `src/hooks` en elke `load…`/`save…` begint met What / Why / Use |
| Een contentblok is één map | een nieuw blok = één map + één regel in de lijst; geen generator, geen migratie |
| Comments leggen uit | 0 bord-/besluitcodes; elk `.ts`/`.tsx`-bestand begint met 1–3 zinnen wat en waarom |
| Namen zeggen wat iets doet | de namen van fase 7 hernoemd; geen `xOf`-functies meer die iets doen |
| Eén bron voor testdata | het testproject; geen seed.sql, geen `src/content`, geen `PAGE_SOURCE` |
| Een junior vindt de weg | README "Waar staat wat" klopt; "Hoe doe ik…" voor pagina, blok, dashboardpagina, tabel, component |
| Gedrag gelijk | per fase: `npm run check` schoon, `out/` gelijk aan de nulmeting, schermafdrukken gelijk, pgTAP groen; zichtbare veranderingen alleen uit §5.5, met akkoord |

## 2. De regels (komen in CLAUDE.md, fase 1)

1. **Een component doet wat zijn naam belooft, en niets meer.** Wat één gebruiker extra nodig heeft, regelt die gebruiker
   (de pagina, het contentblok, de loader) en geeft het mee als gewone data. Geen domeinkennis (DAC, Amelia, events,
   rangen) in een basic. Alleen styling toevoegen aan een bestaand element is geen component: dan is het HTML met een
   class. Een prop, variant of standaardtekst die niemand meegeeft, komt er niet in.
2. **Een routemap** (`src/app/<route>/`) bevat `page.tsx`, eventueel `layout.tsx`, en de onderdelen die alleen die pagina
   gebruikt.
3. **Gedeeld binnen één module** (bijvoorbeeld alle pagina's onder `dashboard/evenementen/`, of de hele `(site)`): in de
   map van die module, geïmporteerd als `../X`.
4. **Gedeeld tussen modules, of tussen site en dashboard**: logica → `src/lib/`, hooks → `src/hooks/`,
   UI → `src/materials/dashboard/` (of `materials/components/` als de site het ook gebruikt), met een story.
5. **Imports**: `./X` of `../X` binnen de app; **nooit `@/app/…`**. Eén ESLint-regel in `npm run check` vangt het, met
   een melding die zegt wat je moet doen. Die regel is één blok in `eslint.config.mjs` en heeft geen onderhoud nodig.
   Deze regels vervangen de oude CLAUDE.md-regel "src/lib pas bij drie gebruikers": twee modules die iets delen, kunnen
   elkaar niet importeren, dus het gaat naar `src/lib`.
6. **De pagina laadt, het component toont.** Een component krijgt het ding dat het toont als één prop (`cost`, `event`),
   plus hooguit een paar keuzes, en `onX`-props voor wat de pagina opslaat. Nooit een id waarmee het zelf laadt.
   Gecontroleerd (`open` + `onOpenChange`, `value` + `onValueChange`); geen tweede ongecontroleerde manier ernaast.
7. **Eén plek laadt en vormt de data.** Een loader in `src/lib` mag rijen teruggeven in de vorm van het component dat
   ze toont, getypt met het props-type van dat component (`import type`). `lib` importeert nooit een component of
   functie uit `materials`. *(Bijgesteld 25 nov in fase 3: de strengere versie, "zelfs geen type", splitste elke loader
   in twee bestanden en maakte het ingewikkelder.)*
8. **Een contentblok is één map** (`Naam.tsx`, `.scss`, `.stories.tsx`, `Naam.editor.ts`, alleen bij data een loader)
   plus één regel in de lijst van blokken. Vaste Nederlandse teksten (een lege regel, knopwoorden) staan in de code, niet
   als prop.
9. **Comments zijn belangrijk waar iets niet vanzelf spreekt**: kort wat en waarom.
   - Een helper, loader of hook (`src/lib`, `src/hooks`, elke `load…`/`save…`) begint met een kop:
     `// What: …`, `// Why: …`, `// Use: <een voorbeeldaanroep>`. Wie hem gebruikt, hoeft de inhoud niet te lezen.
   - Elk ander bestand begint met 1–3 zinnen wat en waarom (bij een component: zijn betekenis).
   - Binnenin alleen het waarom van wat niet vanzelf spreekt.
   - Geen bordnummers, besluitcodes of beeldspraak: schrijf de regel zelf op.
   - Nederlandse schermnamen tussen aanhalingstekens ("Inhoud › Posts"). SCSS zonder comments.
   - Gewoon Engels.
10. **Namen**: functies werkwoord + ding, types met hun domeinwoord (`EventDraft`), booleans `is`/`has`/`can`, handlers
    `handleX`. Links heten overal `url` (nu door elkaar `url` en `href`).
11. **Arrow-functies voor componenten** (CLAUDE.md wint van de code-simplifier-skill waar die `function` voorschrijft).
12. **Elk component heeft een story**, met alleen data, die laat zien wat het component ís.
    - Geen thema-stories (`Dark`, `Light`, `isDarkTheme`): Storybook heeft een colorset-schakelaar.
    - Geen toestand-stories (`Hover`, `Active`, `Disabled`, `Empty`, `Loading`, `Error`, `Open` …): hover en active
      probeer je zelf, de rest is een prop in de controls.
    - Alleen `Default`, plus één story per variant die er echt anders uitziet.

De regels staan uitgewerkt, met voorbeelden, in zes project-skills in `.claude/skills/` (die gaan vanzelf af in de
bijbehorende mappen):
- `designing-components`
- `placing-code`
- `building-content-blocks`
- `testing-with-data`
- `writing-readable-code`
- `executing-the-readability-plan`

CLAUDE.md krijgt de korte regels; de skills het hoe en waarom.

## 3. Fases

Na elke fase: verslag aan Jeffrey (wat veranderde, uitvoer van de controles), hij legt vast; Claude raakt git niet aan.

### Fase 0: vertrekpunt

- **Jeffrey** legt de huidige gestagede wijzigingen vast.
- **Claude** legt een nulmeting vast, alles in de scratchpad:
  - `nvm use` (Node 26) en `npm run check`, met de volledige uitvoer;
  - `npm run build` tegen het testproject, met een kopie van `out/` (hashes en relatieve datums genormaliseerd);
  - een Playwright-script dat inlogt als Oyabun, Lid, Penningmeester en Web developer, en ~15 schermen vastlegt op 1440
    en 390 breed. Het gaat om Start, Evenementen (overzicht, evenement met elke tab, plannen), Geld, Declaraties,
    Inhoud (editor, post, enquête), Leden (lijst, dossier), Beheer, Berichten, Jij en ⌘K;
  - schermafdrukken van alle publieke pagina's;
  - `supabase test db` lokaal (902 tests).

### Fase 1: de regels vastleggen

§2 in CLAUDE.md, kort, in plaats van wat erin overlapt. Ook de regel "src/lib pas bij drie gebruikers" gaat eruit (zie
regel 5). Klaar als Jeffrey de tekst heeft gelezen.

### Fase 2: testdata naar één plek

Het testproject ("DAC website testdata") is al ingericht: 33 migraties, testaccounts per rol, voorbeelddata, en inloggen
met e-mail en Discord.

- **Weg**:
  - `supabase/seed.sql` (die blijft in de git-geschiedenis);
  - `src/content/` (15 pagina's + `site.json`);
  - de `PAGE_SOURCE`-takken in `loadPage.ts`, `loadSiteEvents.ts`, `loadSitePosts.ts`, `feedPageBlocks.ts`,
    `.env.example` en `.env.local`.
- **`supabase/config.toml`**: `[db.seed] enabled = false`. Comments die naar de seed verwijzen passen mee aan
  (`SignIn.tsx`, `config.toml`, de koppen van de pgTAP-bestanden).
- **CI** (`checks.yml`): de build draait nu tegen `127.0.0.1` met een nep-sleutel en kan zo niet slagen.
  - Voorstel: de build leest het testproject (URL en publishable key als secrets).
  - Daarnaast `supabase start` + `supabase test db` in CI, zodat de database-tests bij elke pull request draaien en jij
    lokaal geen Docker meer nodig hebt.
  - De tests tegen het testproject zelf draaien kan niet: de testrunner zit in Docker en vindt het adres van de pooler
    niet.
- **Controle**: de build tegen het testproject is gelijk aan de nulmeting, en de tests zijn lokaal groen zonder seed.

**2b. Testaccounts uit de code** (Jeffrey, 25 nov: "zodat dit soort dingen nooit in de code staan, dan kunnen er ook
geen lekken zijn"):
- **De accounts** staan alleen in de database van het testproject: `auth.users` + `members`, één of meer per rol.
- **In de code** staan geen e-mailadressen en geen wachtwoord meer. `TEST_ACCOUNTS` en `TEST_PASSWORD` gaan uit
  `SignIn.tsx`.
- **Nieuw wachtwoord.** Het oude wachtwoord staat in de git-geschiedenis van de publieke repo en blijft daar staan.
  Pas een nieuw wachtwoord op alle testaccounts maakt dat lek onschadelijk. Het nieuwe staat alleen in `.env.local`
  (en desgewenst in je wachtwoordmanager), nooit in git.
- **Hoe je in `npm run dev` als testrol inlogt**, zonder lijst in de code: zie de keuze in §5.
- **Controle**:
  - `grep` op het wachtwoord en op `@dac.test` in `src/` en in `out/` (de build) vindt niets;
  - inloggen met het oude wachtwoord op het testproject faalt;
  - inloggen per rol met het nieuwe lukt;
  - het schermafdrukscript leest het wachtwoord uit `.env.local`.

### Fase 3: de structuur

Alleen verplaatsen en hernoemen. TypeScript controleert elke import.

1. **Lokale imports**: de 176 imports in de vorm `@/app/<eigen map>/X` worden `./X`.
2. **Logica naar `src/lib/`**:
   - `navigation.ts` → `dashboardModules.ts`
   - `formatWhen.ts`
   - `standingOf.ts` → `getStanding.ts`
   - `loadEvents.ts`, `loadConvention.ts`, `loadMoney.ts`, `loadContent.ts`, `surveyStatus.ts`

   Omzetters naar component-props (`toEventListItem`, `toCostRow`, `toClaimRow`) gaan naar de map van hun component.
3. **Hook**: `useDashboard.ts` → `src/hooks/` (41 gebruikers).
4. **UI naar `src/materials/dashboard/`**, elk met een story:
   - **MoneyList**: `rows` + 1–2 keuzes.
   - **CostDrawer**: wordt `cost` + `onSave` + `onClose`; het opslaan gaat naar `src/lib/saveCost.ts`.
   - **MessageList**: `TOPICS` en het rijtype gaan naar `src/lib`.
   - **PlaceholderPage**: krijgt de prop `module` in plaats van `useDashboard`.
   - **PrintSheet**.
5. **Blijft in zijn module**, alleen de import wordt `../X`:
   - evenementen: `PublishChecklist`, `PublishDialog`, `AddStaffDialog`;
   - inhoud: `MediaPicker`, `SitePreview`, `PreviewScreen`, `ExportDialog`;
   - leden: `TicketRows`, `History`, `loadDossier`;
   - geld: `Receipt`;
   - beheer: `internalRoles.ts` → `internalRoleLabels.ts`;
   - in `(site)`: `loadPage`, `getBuildSupabase`, `PageBlocks`, `SiteFrame`.
6. **Naar de enige gebruiker**:
   - `loadNotifications` → `meldingen/`
   - `loadOwnCard` → `jij/`
   - `ReplyBox` → `berichten/mail/`
   - `DeleteEventDialog` → `plannen/`
   - `EventsOverview` → `concepten/`
   - `PageNotFound` → naast `not-found.tsx`
   - `lib/pushSubscription` → `jij/meldingen/subscribeToPush.ts`
   - `hooks/useHotkey` → de map van DashboardSearch
   - `hooks/usePagination` → de map van Pagination (of weg met Pagination, fase 5)
7. **Stijlen over modules heen**: wat Jij en Start gebruiken uit `evenementen.scss` en `geld.scss`, verhuist naar de
   stylesheet van het gedeelde component.
8. **De ESLint-regel aan**: `no-restricted-imports` op `@/app/**` in `eslint.config.mjs`, met de melding "Importeer
   nooit uit src/app: eigen map = ./X, gedeeld = src/lib, src/hooks of src/materials". Daarna faalt `npm run check` op
   elke overtreding.

### Fase 4: de paginabouwer

**Nu**: de generator leest props-types, comments, stories en de woordenlijst. Hij schrijft `blocks.generated.ts` en,
als er iets verandert, een migratie met een kopie van welk veld een redacteur mag wijzigen. Verder:
- `feedPageBlocks.ts` vult de blokken via een centrale lijst `DATA_PROPS`;
- een test houdt het gegenereerde bestand en de databasekopie gelijk.

**Straks**: alles van een blok staat in zijn eigen map, plus één regel in `src/materials/contentBlocks/contentBlocks.ts`.

```
src/materials/contentBlocks/Agenda/
  Agenda.tsx             het blok
  Agenda.scss
  Agenda.stories.tsx     Default-args = agendaEditor.startProps (één bron)
  Agenda.editor.ts       naam in de editor, groep, startwaarden, de velden die de redactie mag aanpassen
  loadAgendaEvents.ts    alleen bij een blok met data
```

```ts
// contentBlocks.ts: de enige lijst; de site, het voorbeeld en de editor lezen hem.
export const CONTENT_BLOCKS: Record<string, ContentBlock> = {
	Agenda: {
		component: Agenda,
		editor: agendaEditor,
		load: loadAgendaEvents,
	},
	Questions: {
		component: Questions,
		editor: questionsEditor,
	},
};
```

Een editorbestand bestaat uit gewone data, met één sleutel per regel (`kind`, `path`, `label`, `max` …).

1. **Typen naar `src/lib`**:
   - `pageVersion.ts`: `PageBlock`, `PageSettings`, `MenuPlace` en het type van een loader;
   - `blockEditor.ts`: de veldsoorten (tekst, getal, link, adres, event, foto, focuspunt, schakelaar, keuze, vinklijst,
     regels, lijst, en "alleen tonen bij").
2. **Database**: één migratie `<tijd>_stop_checking_block_fields.sql`.
   - **Weg**: `editable_block_fields`, `is_field_change`, `is_known_block` en zeven hulpfuncties. Het deel van
     `check_page_version_change` dat redacteuren per veld controleerde, gaat eruit.
   - **Blijft**: RLS op wie bewerkt, dat alleen de web developer goedkeurt en publiceert (nagekeken in de SQL), de vorm
     van een blok, de vijf kleurvlakken, unieke id's, `has_unsafe_link`, en Home op `/`.
   - **Erbij: één algemene controle tegen ruwe HTML.** Footer en QuoteCard geven opgeslagen objecten in hun geheel door
     (`{...action}`), en Interactive zet onbekende props op het HTML-element. Zo zou een redacteur via de API
     `dangerouslySetInnerHTML` in een blok kunnen zetten. Dat script draait dan in het voorbeeld met de sessie van de
     web developer, nog vóór de goedkeuring. Nagekeken in de code.
     - Eén regel in de trigger sluit dat: een blok bevat nooit die sleutel.
     - Daarnaast geven Footer en QuoteCard voortaan alleen `value` en `url` door.
   - **pgTAP**:
     - `edit_every_block_field.test.sql` vervalt;
     - uit `content.test.sql` gaan 4 asserts, uit `arrange_blocks_and_page_settings.test.sql` 3;
     - een nieuwe `stop_checking_block_fields.test.sql` controleert dat vrij wijzigen mag, en dat ruwe HTML, een
       onbekende kleur en `javascript:` nog steeds worden geweigerd.
   - Lokaal en op het testproject valt dit onder het akkoord op dit plan. **Live alleen met akkoord op dat moment**.
3. **Editorbestanden en de lijst**:
   - 36 + 2 editorbestanden. Navigation en Footer zijn "onderdelen van de site": nooit in Blok toevoegen, geen
     kleurvlak.
   - Ze worden **eenmalig omgezet** uit `blocks.generated.ts`, met een wegwerpscript in de scratchpad.
   - De zes kopvelden staan één keer in `SectionHead/SectionHead.editor.ts`.
   - **Gelijkheidscontrole**: een wegwerptest vergelijkt per blok de nieuwe velden met de oude.
   - Daarna lezen `PageBlocks`, `pageBlocks.ts`, Blok toevoegen, `BlockIcon` en het voorbeeld alleen nog
     `CONTENT_BLOCKS`.
   - **Weg**: de generator, `blocks.generated.ts`, `fieldWords.ts` (de groepen blijven, ~20 regels),
     `pageBlocks.test.ts`, `npm run blocks:generate`.
   - Met `pageBlocks.test.ts` gaat ook de enige Vitest-test weg, en dus `vitest`, `npm test` en de CI-stap. CLAUDE.md §6:
     Vitest komt terug met de eerste test die zijn plek verdient.
4. **Data in blokken**:
   - `nieuws/[slug]/Article.tsx` gaat met ShareButton naar `src/materials/structures/Article/`, met een story.
   - `loadSiteEvents.ts` en `loadSitePosts.ts` gaan naar `src/materials/contentBlocks/`.
   - Negen kleine loaders in de map van hun blok vervangen `DATA_PROPS`.
   - `loadPage.ts` (build) en het voorbeeld (browser) roepen per soort blok één keer de loader aan.
   - `feedPageBlocks.ts` vervalt.
5. **Controle**:
   - `out/` is gelijk, vooral `/`, `/agenda`, `/team`, `/steun-dac`, `/nieuws` en `/events/*`;
   - in de dev-server: de velden van elk blok, Blok toevoegen, "Ter goedkeuring", Navigatie en footer, typen in een
     datablok, en een event-blok zonder keuze;
   - een pagina bewerken → versturen → goedkeuren → live.

Weg ~10.150 regels, nieuw ~4.300 (vooral editorbestanden), netto ongeveer −5.800.

Wat je kwijtraakt:
- een tikfout in een veldpad vang je pas in het voorbeeld;
- de generator controleerde dat startwaarden naar bestaande bestanden wijzen;
- de editorpagina laadt alle blokken mee (ik meet het in de build).

### Fase 5: componenten terug naar hun betekenis

Per component: is de betekenis in één zin te zeggen, en doet het precies dat? Wat er niet bij hoort, gaat naar de
gebruiker die het nodig heeft, of weg als niemand het gebruikt. Na fase 4 is dat eenvoudig: een prop van een blok weghalen
is ook het veld uit `<Naam>.editor.ts` halen. Er is geen generator en geen migratie meer, en de testdata past mee.

#### 5.1 Media, het voorbeeld

**Betekenis**: een `<figure>` met één afbeelding of één video, in een lijst met de vorm die je meegeeft. Een video kan
eerst een stilstaand beeld met een afspeelknop tonen, zodat er geen speler laadt tot iemand erom vraagt.

| Nu in Media | Hoort het erbij? | Waar het heen gaat |
| --- | --- | --- |
| `fallback`, `MediaFallback`, Amelia per kleur, 6 tintklassen, de tv-icoon | nee: dat is "wat toon je bij een event zonder foto", DAC-kennis | één klein component `PhotoPlaceholder` in components (tv op lila, Amelia op een zachte kleur; dezelfde CSS, er verandert niets zichtbaars). Het vervangt ook de vier andere plekken die nu zelf "Amelia op een kleur" maken (Gallery, WhoAmeliaIs, AmeliaHeader, EveryWeek, WhereYouFindUs, EmptyState). De loader geeft `placeholder` naast `media`; de gebruiker tekent `media ? <Media/> : <PhotoPlaceholder/>` |
| `title`, `length` (naam en duur op het stilstaande beeld) | nee; niemand gebruikt ze | weg |
| `credit` | nee; niemand gebruikt hem (Hero zet hem alleen op leeg) | weg |
| `variant: 'plain'` (24 keer: logo's, tekeningen, bonnetjes) | nee: een logo is geen media in een lijst | een gewone `<img>` bij de gebruiker. De ESLint-regel `@next/next/no-img-element` gaat één keer uit in `eslint.config.mjs` (een statische export heeft geen beeldserver voor `next/image`); dat ruimt ook 6 `eslint-disable`-comments op |
| vaste set vormen (`'16:10'`…), een object per schermbreedte, `RATIO_VALUES`, de max-breedte-rekensom, gegenereerde klassen | de vorm hoort uit een prop te komen, als gewone CSS | `ratio?: string` (`'16 / 10'`, `'4 / 3'`, `'1'`) als `--media-ratio`; een andere vorm per schermbreedte zet de gebruiker in zijn eigen scss (zoals Article en PageHeader al doen) |
| `provider`, `embedId` (YouTube, Vimeo, TikTok, Wistia) | niet in jouw definitie; alleen het ongebruikte blok TextMedia biedt het | weg (beslissing §5.6) |
| `type`, `src`, `alt`, `poster`, `crop`, `mode`, `caption`, `width`/`height`, `eager`, `className` | ja | blijft |

```ts
export type MediaProps = {
	// A picture or a video file. Defaults to 'image'.
	type?: 'image' | 'video';
	// The address of the picture or the video.
	src: string;
	// What it shows, for screen readers; empty for a decorative picture. Defaults to ''.
	alt?: string;
	// The frame's shape as a CSS aspect ratio: '16 / 10', '4 / 3', '1'. Defaults to '16 / 10'.
	ratio?: string;
	// fill crops the picture to fill the frame; fit shows all of it. Defaults to 'fill'.
	mode?: 'fill' | 'fit';
	// The point that stays in view when the frame crops, as a CSS object-position: '50% 30%'. Defaults to the centre.
	crop?: string;
	// For a video: the picture shown until the video plays. Without autoplay it carries a play button, and the video
	// loads only when that is pressed. Defaults to none.
	poster?: string;
	// For a video: plays as soon as it can, muted and looping (browsers only allow autoplay without sound); the poster
	// shows until it starts. Defaults to false.
	autoplay?: boolean;
	// One line of text under the frame. Defaults to none.
	caption?: string;
	// The file's size in pixels, so the page keeps its space before it loads.
	width?: number;
	height?: number;
	// Loads at once instead of when scrolled into view; only for the first picture on a page. Defaults to false.
	eager?: boolean;
	className?: string;
};
```

Van 19 naar 13 props. `Media.tsx` gaat van 257 naar ~100 regels, `Media.scss` van 177 naar ~60.
Gevonden onderweg: een nieuwsbericht zonder foto toont nu een leeg grijs vlak (`Article.tsx:105`).

#### 5.2 Door niets gebruikt: Jeffrey beslist per stuk (later)

Veel ongebruikt betekent dat het tijdens het bouwen vergeten of kwijtgeraakt is. Per stuk zijn er dus drie antwoorden:
**weg**, **houden**, of **alsnog gebruiken** waar het voor bedoeld was. Een basic met een goede definitie blijft (dan
wel bijgesneden tot die definitie). De kolom "advies" is alleen een startpunt voor dat gesprek.

| Component | Wat het doet | Regels | Advies |
| --- | --- | --- | --- |
| components/AccountStatus | stand van een lid met warns | 279 | weg: Jij bouwt dezelfde kaart al zelf, WarnStatus doet het in het dashboard |
| components/Moment | gebeurtenis op een tijdlijn | 429 | weg: dashboard/Timeline doet dat al |
| components/AnnouncementBar | één regel nieuws boven het menu | 123 | weg |
| components/MarqueeTicker | strook tekst die eindeloos schuift | 243 | weg |
| components/Swiper | slides om te vegen, met video | 552 | weg (ook het pakket `embla-carousel-react`) |
| components/VideoLightbox | video schermvullend (alleen Swiper gebruikt hem) | ~200 | weg |
| components/ItemCardGrid | raster met filters en sortering | 622 | weg |
| components/Pagination | paginanummers (alleen ItemCardGrid gebruikt hem) | ~330 | weg |
| components/CookieConsent | cookiebanner | 462 | weg zolang er geen trackers zijn |
| components/NewsletterForm | nieuwsbrief-aanmelding | 243 | weg: er is geen nieuwsbrief |
| components/Steps | "stap 2 van 4" | 127 | weg |
| components/ScrollProgress | balk die vult bij scrollen | 152 | weg |
| basics/CountUp | getal dat optelt | 149 | basic met een duidelijke definitie: houden |
| basics/Rating | sterren | 128 | basic met een duidelijke definitie: houden |
| dashboard/Amount | groot bedrag | 70 | weg: NumberTile doet het |
| forms/CheckboxGroup | groep vinkjes | 170 | weg: over-gebouwd, en de enige gebruiker van drie extra Checkbox-props |
| forms/Slider | schuif | 267 | weg |
| contentBlocks/TextMedia | tekst naast een foto of video | ~150 | op geen pagina; het enige blok met de Media-extra's. Weg, of houden als vrij blok met de slankere Media |

#### 5.3 Basics: houden, bijgesneden tot hun definitie

VisuallyHidden (tekst alleen voor schermlezers), Divider (een scheidingslijn), Shortcut (een toets), Skeleton (een
laadvorm) en DateLine (een datumregel) zijn dun, maar hun definitie is goed: ze blijven. Wat eraf gaat, is wat buiten die
definitie valt en door niemand wordt gebruikt:
- Divider: de staande variant en de variant met tekst;
- Shortcut: meerdere toetsen achter elkaar;
- Skeleton: drie hoekmaten, cirkel en regels (en geen rauwe rem-maten meer van de gebruikers).

Ook de hand-geschreven `sr-only` (6×) en de eigen `<kbd>` in Menu gaan dan via deze basics.

#### 5.4 Geen component: wordt gewone markup bij de enige gebruiker (Jeffrey beslist per stuk)

| Nu | Wordt |
| --- | --- |
| components/List | acht regels Columns/ListItem in HomeAgenda (de enige gebruiker) |
| components/CardStage | `hasStage` op MemberCard (de rangkleuren staan daar al) |
| dashboard/Category | markup in MoneyList (de enige gebruiker) |
| dashboard/Quote | `<blockquote className="body quote">`, aanhalingstekens via CSS |

#### 5.5 Samenvoegen

- **ActivityCard → PhotoCard** (`isTextOnTop`). Zelfde kaart, de tekst staat alleen boven. WhatWeDo houdt zijn eigen
  itemvorm.
- **Drawer → Modal** (`isDrawer`). De tsx is gelijk, alleen de CSS verschilt.
- **Radio → RadioGroup**. RadioGroup is de enige gebruiker.
- **NumberField**: het eigen label-, hint- en foutsysteem gaat weg. Field doet dat al (`isMoney` in plaats van een
  `format`-object; de Nederlandse knopwoorden vast).
- **QuoteCard** wordt alleen een citaat. Twee van de vier varianten zijn geen citaat: de "foto" wordt Media met een
  onderschrift in Stories, de "uitnodiging" wordt Note.
- **PageHeader** wordt drie blokken. De header zelf, **ContactForm** (formulier, versturen; staat op contact en onderaan
  partners) en **HouseRules** (regels). Nu zitten die achter een `variant` die de editor niet eens kan zetten. Omdat
  live leeg is, past alleen de testdata mee.

#### 5.6 Terug naar hun taak

Per component wat eraf gaat. Behalve waar §5.6 iets noemt, verandert er niets zichtbaars.

- **Contentblokken**:
  - **Agenda**: 11 props die op geen pagina staan (`hasOnline`, `hasMeetups`, `hasCons`, `hasCreative`, `isNextLarge`,
    `hasFilters`, `hasFaces`, `hasCalendarLink`, `limit`, `calendarUrl`, `emptyText`) → `{ colorset, heading, events }`.
    "Wie gaat er" laden gaat naar een `ConnectedAgenda` in `(site)`, net als bij Event.
  - **EveryWeek**: de naast-elkaar-weergave, de vaste avond, en `usualCount` en `faces` (nooit gevuld) gaan eraf.
  - **Team**: `groups` en `hasResponsibilities` gaan eraf.
  - **SupporterThanks**: de mini-vertaling `{aantal}` wordt één Nederlandse zin.
  - **Navigation**: `member` gaat eraf (nooit meegegeven; een statische site weet niet wie er is ingelogd), net als
    `openMenu` en `isOpen` (alleen voor stories). Naar boven scrollen hoort bij SiteFrame.
  - **Cons**: `hasOrganiserCell` en `logo` gaan eraf; Cons krijgt Columns.
  - **Hero, History, Questions**: altijd-aan-schakelaars worden vast.
  - **Vaste lege regel**: `emptyText` in 8 blokken wordt een vaste Nederlandse zin.
  - **Kopvelden in de editor**: alleen label, titel, intro (en link waar die gebruikt wordt); `heading.action` en
    `heading.layout` vervallen.
- **Componenten**:
  - **Card**: 4 varianten en 6 props die niemand gebruikt gaan eraf. Card krijgt wat 5 pagina's nu zelf bouwen:
    `title`, `link` of `aside` rechts naast de titel.
  - **MemberCard**: `side` (alleen stories) gaat eraf, net als de inlogtekst (die hoort bij SignIn). De herhaalde
    versiering van voor- en achterkant wordt één onderdeel.
  - **CardPanel en CardViewer**: standaardteksten die niemand verandert, en de nooit getoonde Ko-fi-regel, gaan eraf.
  - **Notification** heeft geen props meer.
  - **Person, StandingHistory en PostAside** (één gebruiker elk) gaan naast hun pagina, met hun dode takken eraf.
    PostCard verliest de rijweergave (die gaat met PostAside mee naar Article) en zijn eigen soortnamen (de loader
    schrijft het woord).
  - **Tabs** wordt alleen links (de Base UI-tak is dood).
  - **FactList**: `card` gaat naar WhoAmeliaIs.
  - **SectionHead**: `centered` gaat eraf.
  - **Menu, Modal en Tabs**: de ongebruikte `defaultOpen`/`defaultValue` gaan eraf.
- **Basics**:
  - **Alert**: `success` en `neutral` gaan eraf.
  - **Progress**: de bewegende balk gaat eraf.
  - **Title**: `href` en `id` gaan eraf.
  - **Interactive**: `rel` gaat eraf.
  - **ListItem**: `disabled` gaat eraf.
  - **Container**: `element` gaat eraf.
  - **Content**: `style` gaat eraf.
  - **UserChip**: `rank` wordt `detail`, en UserChip verhuist naar components.
- **Formulieren**: in 11 componenten is `ref` gedeclareerd maar nooit gebruikt; de ongecontroleerde tweede manier zit in
  7 componenten. Verder:
  - **Checkbox**: label zonder HTML-parser.
  - **Switch**: alleen de rij-weergave.
  - **Field en FieldSet**: de liggende weergave gaat eraf.
  - **FileUpload**: de nooit getoonde bestandenlijst en de Engelse standaardtekst gaan eraf.
  - **Select**: `side` en `readOnly` gaan eraf.
- **Dashboard**:
  - **DashboardMenu**: `siteUrl` gaat eraf, net als de tak zonder ledenmenu; de functie van 290 regels wordt vier delen.
  - **DashboardSearch**: `defaultQuery` en `onSelect` gaan eraf.
  - **DashboardHeader**: `facts` wordt `Meta`, `HeaderTag` wordt `TagProps`.
  - **InlineError**: `retryLabel` gaat eraf.
- **Stories** (van de 334 story-exports): de thema- en toestand-stories gaan weg, want ze tonen een prop die je in de
  controls zet. Het gaat om ~31 stuks:
  - `Empty` ×10
  - `Disabled` ×4
  - `Error` / `WithError` / `ValidationError` ×5
  - `Loading` ×2
  - `ReadOnly` ×2
  - `MenuOpen` / `PhoneMenuOpen`
  - `Light` / `Dark`
  - `Active`

  De twee `Interactive`-stories bekijk ik eerst: als het een gebruiksvoorbeeld is, blijven ze. Elk nieuw of verhuisd
  component krijgt een `Default`-story.

Netto voor fase 5: ongeveer −8.000 regels (tsx, scss, stories), van 143 naar ~115 componenten.

#### 5.7 Besloten en nog open in fase 5

Besloten (24 nov):
- **Video in Media**: ja. Media laat een afbeelding of een video zien, en `type` zegt welke het is. Een video heeft
  `poster` (het plaatje tot de video speelt) en `autoplay`. Embeds (YouTube …) gaan weg.
- **Event blijft een blok** in Blok toevoegen. Dat het nergens staat, is vergeten werk, geen reden om het weg te halen.
- **Elk component heeft een story**, ook alles wat nieuw is of verhuist (PhotoPlaceholder, ContactForm, HouseRules, de
  vijf dashboardonderdelen, Article).

Nog open:
1. **De lijsten van §5.2 en §5.4**: per stuk weg, houden of alsnog gebruiken.
2. **De muur van Stories** (het blok "In hun eigen woorden" op Home en Community). Die muur laat 8 citaten en foto's zien,
   en elk staat op een eigen plek, per scherm anders. Nu kiest de redactie in de editor voor elk van de 8 items drie
   plekken (telefoon, tablet, computer): 24 keuzevelden. Op Home en Community zijn die keuzes precies hetzelfde. Het
   voorstel: de plekken staan vast in de code, en de redactie vult alleen de citaten en foto's in. Nadeel: de muur
   heeft dan altijd precies die 8 plekken.
3. **Vijf kleine dingen die je op het scherm zou merken**, elk apart:
   - Op een eventkaart staat een link "In je agenda". Die gaat nu naar de pagina van het event, niet naar je agenda.
     Weghalen, of een echte link maken die het event in je agenda zet (een .ics-bestand)?
   - In de zoekbalk (⌘K) staan bij twee acties de letters W en N, alsof dat sneltoetsen zijn. Die doen niets. De letters
     weghalen, of de sneltoetsen laten werken?
   - Een nieuwsbericht zonder foto toont bovenaan een leeg grijs vlak. Voorstel: dan geen vlak.
   - De naam van de schrijver onder een nieuwsbericht is een knop die niets doet (hij krijgt wel focus met Tab).
     Voorstel: een gewone naam met foto.
   - Vier kaarten in het dashboard hebben hun titel als gewone tekst in plaats van als kop. Voor het oog verandert er
     niets; een schermlezer leest het dan als kop.

#### 5.8 Volgorde en controle

1. Eerst wat weggaat (§5.2) en wat geen component is (§5.3).
2. Dan Media en de bijbehorende PhotoPlaceholder; dan de samenvoegingen; dan de rest per laag.

Per component: het component, de gebruikers, de story, het editorbestand en de testdata. Daarna `npm run check`, de
schermafdrukken van de pagina's waar het staat, en de `out/`-vergelijking.

### Fase 6: dubbele code en drie te grote bestanden

- **Dubbel**:
  - `initialsOf` (5×) → `src/lib/getInitials.ts`
  - de telefoon-mediaquery (4×) → `src/hooks/useMediaQuery.ts`
  - `modules.find(…)?.access === 'edit'` (12×) → `hasEditAccess(modules, url)`
  - `startOfWeek` (3×) → één functie
  - `capitalise`: inline laten
  - CSS die fase 3 moest kopiëren, omdat twee modules dezelfde class gebruiken: `.money-card` (in `geld.scss` en
    `jij/declaraties/declaraties.scss`) en `.event-places` (in `evenementen.scss` en `start.scss`) → één gedeeld
    onderdeel, of de Card van materials
  - de vijf `(site)`-imports van typen via `../dashboard/inhoud/pagina/pageBlocks` verdwijnen in fase 4
    (`src/lib/pageVersion.ts`)
- **Splitsen**, alleen waar laden of opslaan en tonen door elkaar staan:
  - `plannen/page.tsx` → `loadEventDraft.ts`, `saveEventDraft.ts`, `PhotoField.tsx`
  - `MemberCard.tsx` → de 3D-scène in `createCardScene.ts`
  - `posts/post/page.tsx` → `usePostAutosave.ts`

  De andere grote bestanden zijn één samenhangend scherm en blijven heel.
- **Kleine regelbreuken**:
  - zes dichte dubbele ternaries;
  - twee ketens van drie array-methodes;
  - twee JSX-variabelen (`settings`, `header`);
  - ~25 rauwe opacity- en px-waarden in de scss van de formulieren, terwijl er tokens voor zijn.

### Fase 7: namen

- **Functies `xOf` worden werkwoord + ding**:
  - `gapsOf` → `findRosterGaps`
  - `rosterDaysOf` → `buildRosterDays`
  - `dutchDayOf` → `getDutchDay`
  - `nextOwnShiftOf` → `findNextOwnShift`
  - `ownPackingOf` → `countOwnPacking`
  - `modulesOfKeys` → `filterModulesByKeys`
  - `closingMomentOf` → `getClosingMoment`
  - `firstShiftOf` → `findFirstShift`
  - `greetingOf` → `getGreeting`
  - `statusLineOf` → `formatStatusLine`
  - `percentOf` → `calculatePercent`
  - `mostChosenOf` → `findMostChosen`
  - `fileNameOf` → `getFileName`
  - `firstNameOf` → `getFirstName`
  - `slugOf` → `makeSlug`
  - `extraFieldsOf` → `collectExtraFields`
  - de twee `conDatesOf` → `getConDates` en `formatConDates`
- **Types met hun domeinwoord**:
  - `Loaded` (5×) → per scherm
  - `Part` → `EventTab` / `MemberTab`
  - `View` → `…Filter`
  - `Filter` (7×), `Cell` (2×), `Draft` (5×) → met domeinwoord
  - `Numbers` / `Remaining` → `AfterConNumbers` / `AfterConTodo`
- **Booleans en handlers**: `empty` → `isEmpty`, `playing` → `isPlaying`, `shown…` → `visible…`; handlers aan een
  `onX` heten `handleX`.
- **Links overal `url`**: nu gebruiken 6 componenten `href`.
- **Overal dezelfde propnaam voor hetzelfde** (Jeffrey, 25 nov: "wat heeft het voor nut om dingen rules te noemen als
  je het ook gewoon items kan noemen?"):
  - de lijst die een component toont heet altijd `items`. Dat is nu bij 22 componenten zo, en bij ~50 niet (`rules`,
    `cons`, `members`, `moments`, `posts`, `options`, `rows` …);
  - alleen een tweede lijst krijgt een eigen naam, uit een vaste set: `actions`, `filters`, `tabs`, `facts`;
  - een afbeelding of video heet `media` (nu ook `photo`, `picture`, `image`), een link `url`, de kop van een sectie
    `heading`, de tekst van een klein element `value`, en lopende tekst `text`;
  - opgeslagen blokken krijgen de nieuwe namen via één migratie, alleen op het testproject. Live is leeg.
  De woordenlijst staat in CLAUDE.md §3 en in de skill writing-readable-code.
- **Bloknamen** die niet zeggen wat ze doen (HomeAgenda, AboutHeader, AmeliaHeader, Report, Cons): voorstel per stuk,
  alleen met akkoord. Live is leeg, dus nu kost het weinig.
  - **Aangescherpt (Jeffrey, 25 nov)**: een blok heet naar zijn **vorm**, niet naar zijn ene gebruik. Dus
    `[media | kop + tekst]` heet `MediaText`, niet `WhoAmeliaIs`, zodat het ook voor andere dingen kan dienen.
  - Blokken met dezelfde vorm worden één blok.
  - Alleen een databron (een loader voor events, posts of het team) is een reden voor een eigen blok.
  - Dit geldt voor alle ~38 blokken. Er komt eerst een inventaris met een voorstel (vorm, naam, samenvoegen), dat
    Jeffrey goedkeurt. Daarna volgen de hernoeming en één migratie voor de opgeslagen pagina's (testproject).

### Fase 8: comments

Per map, `src/app/dashboard` eerst:
- de 136 verwijzingen naar borden en besluiten worden de regel zelf, of gaan weg;
- de 17 keer beeldspraak verdwijnt;
- elke helper, loader en hook (`src/lib`, `src/hooks`, de `load…`/`save…`-bestanden, ~30 stuks) krijgt de kop
  `What` / `Why` / `Use` met een voorbeeldaanroep;
- elk ander bestand krijgt een kop van 1–3 zinnen bovenaan; bij een component is dat zijn betekenis;
- waar iets niet vanzelf spreekt, een korte uitleg van wat en waarom;
- de 169 regels SCSS-comments gaan weg.

| Voor | Na |
| --- | --- |
| `SiteFrame.tsx:10` "the menu bar on the cream table, the white sheet that holds the page's tiles, and the footer as a white card on the table under the sheet" | "The frame around every public page: the menu bar on top, the page in a white panel, and the footer below it." |
| `evenement/page.tsx:356` "Kosten is the whole event team's, also without Geld (decision of 22 November, before V29)." | "Everyone on the event team sees the "Kosten" tab, also without access to "Geld". Changing a cost stays with "Geld"." |
| `Agenda.tsx:292` "… so the site loads them in the browser (decision V2) …" | "The site is built ahead of time, so "who goes" and "places left" would be stale. The browser loads them and lays them over the built events." |

### Fase 9: de kaart

- **`README.md`**:
  - "Waar staat wat": de echte mappen, één regel per map.
  - "Hoe doe ik…": een pagina toevoegen; een contentblok; een dashboardpagina (menu, rechten); een tabel met RLS en een
    pgTAP-test; een component (met de vraag "wat is zijn betekenis?"); lokaal testen (Storybook, `LOCAL_DEV`,
    testaccounts).
  - "Wat doet `npm run check`, en wat doe je als hij faalt": TypeScript (types kloppen), ESLint (regels, waaronder de
    import-regel) en knip (ongebruikte bestanden en exports). Per tool: hoe een melding eruitziet en wat je dan doet.
    Zo is de linter geen zwarte doos.
  - De zes skills: wat ze zijn en wanneer ze afgaan.
- **CLAUDE.md** laadt de README met `@README.md`; het oude blok "What is here" gaat weg.
- **`VOORTGANG.md`** bijwerken.

## 4. Controle na elke fase

1. `nvm use`; `npm run check` schoon, de hele uitvoer gelezen.
2. `npm run build` tegen het testproject; `out/` vergeleken met de nulmeting.
3. De schermafdrukken van fase 0 opnieuw, naast de nulmeting gelegd.
4. `supabase test db` lokaal als er een migratie bij kwam.
5. `VOORTGANG.md` bijwerken; verslag aan Jeffrey met de uitvoer.

## 5. Wat Jeffrey nog beslist

1. **Fase 2**: ~~de build en de database-tests in GitHub Actions~~ besloten 25 nov: ja, en de secrets
   `TEST_SUPABASE_URL` en `TEST_SUPABASE_PUBLISHABLE_KEY` staan op GitHub.
   **Fase 2b**: hoe log je in `npm run dev` in als testrol, nu er geen lijst meer in de code staat?
2. **Fase 4**: de algemene controle tegen ruwe HTML in blokken.
3. **Fase 5**: de open punten van §5.7.
4. **Los, maar nu het goedkoopste moment**: live is leeg. De 33 migraties bevatten functies die twee of drie keer
   opnieuw gedefinieerd worden. Wil je ze vóór livegang samenvoegen tot één migratie per onderwerp (leden, evenementen,
   geld, inhoud, berichten …), zodat een junior elke tabel in zijn eindvorm op één plek leest? Na livegang kan dat niet
   meer.
5. **CLAUDE.md staat in `.gitignore`**, dus het regelboek zit niet in git. Een junior die de repo binnenhaalt, heeft het
   niet. Zal CLAUDE.md wel in git? De skills gaan er sinds 24 nov wel in.

Besloten op 24 nov: **ESLint blijft.** Het plan voegt alleen de import-regel toe en zet `no-img-element` één keer uit. De
README legt uit wat `npm run check` doet en wat je doet als hij faalt.

## 6. Risico's

- **Hoog: gedrag verschuift ongemerkt.** Er zijn weinig tests buiten de database. Daarom komen verplaatsen en
  herschrijven nooit in één stap, is er een `out/`-vergelijking voor de site en schermafdrukken voor het dashboard, en
  kunnen zichtbare veranderingen alleen uit §5.6 komen.
- **Middel: globale SCSS** kan wegvallen na verplaatsen zonder foutmelding; de schermafdrukken vangen dat.
- **Middel: Media en PhotoPlaceholder** raken ~45 bestanden. Per gebruiker kijken, vooral logo's (een `<img>` kan een
  witregel onder zich krijgen).
- **Middel: fase 4 en 5 raken de database en de testdata.** Eerst lokaal en op het testproject; live pas met akkoord.
- **Laag**: relatieve datums ("over 3 dagen") maken de `out/`-vergelijking per dag anders; die worden genormaliseerd.

## 7. Omvang

| Fase | Inschatting |
| --- | --- |
| 0 vertrekpunt + 1 regels | ~1,5 u |
| 2 testdata | ~1 u |
| 3 structuur | ~3–4 u |
| 4 paginabouwer | ~6–8 u |
| 5 betekenis | ~8–10 u |
| 6 dubbel + splitsen | ~3 u |
| 7 namen | ~2 u |
| 8 comments | ~4 u |
| 9 kaart | ~1 u |

In totaal ruwweg −14.000 regels (paginabouwer en fase 5 samen), met dezelfde site en hetzelfde dashboard.
