// What: stops the clock for every story, on a Friday morning in December 2026.
// Why: many screens say something about today ("Over 2 dagen", "10 min", the roster of a con day). With a moving clock a
// story's data would have to move along, and the same story would look different tomorrow; now a story writes plain
// dates and always looks the same, so two versions of it can be compared.
// Use: preview.tsx imports this file first, before anything asks what time it is. Timers and animations keep running.

const STORY_NOW = new Date('2026-12-18T10:30:00+01:00').getTime();
const RealDate = Date;

globalThis.Date = new Proxy(RealDate, {
	construct: (target, args: unknown[]) => Reflect.construct(target, args.length > 0 ? args : [STORY_NOW]),
	apply: () => new RealDate(STORY_NOW).toString(),
	get: (target, key) => (key === 'now' ? () => STORY_NOW : Reflect.get(target, key)),
});
