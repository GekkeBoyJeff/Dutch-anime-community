// What: the drawable thing that belongs to an AniList tag or genre: a volleyball for "volleyball", a guitar for "band".
// Why: a player who does not know an anime cannot draw its characters from a name, but can draw a thing. AniList tags
// are voted on per anime and the catalog keeps only tags with a rank of 60% or more, so a tag here is a real property
// of that anime. scripts/buildPictionaryCatalog.mjs reads the keys to decide which tags the catalog keeps, so this file
// holds only TypeScript that Node can strip (types, no enums and no `@/` imports).
// Use: const thing = findDrawableThing('volleyball'); then thing.text, thing.search and thing.icon.
//
// Rules for an entry:
// - The thing fits (nearly) every anime with the tag. A tag too broad to promise one thing ("super power",
//   "philosophy") is left out on purpose: a wrong hint costs the drawer the round.
// - The thing points at the anime. A broad tag (school, travel, magic) promises no thing that tells one anime from
//   another, so it is not here: "a school bag" helps nobody guess.
// - `text` is Dutch, short, and drawable in a few seconds; `search` is the same thing in English, for the image search
//   with the anime's title ("Haikyu!! A volleyball").
// - `icon` is the line drawing that shows how to draw it (hintIcons.ts).
// Keys are lower case; genres (Music, Mecha, Mahou Shoujo) are here too.

import type { HintIconName } from './hintIcons';

// One thing to draw for a tag.
export type DrawableThing = {
	// What to draw, in Dutch: "Een volleybal".
	text: string;
	// The same in English, for the image search: "A volleyball".
	search: string;
	// The line drawing that shows how to draw it.
	icon: HintIconName;
};

export const DRAWABLE_TAGS: Record<string, DrawableThing> = {
	volleyball: {
		text: 'Een volleybal',
		search: 'A volleyball',
		icon: 'Volleyball',
	},
	basketball: {
		text: 'Een basketbal met netje',
		search: 'A basketball and hoop',
		icon: 'Volleyball',
	},
	baseball: {
		text: 'Een honkbal met knuppel',
		search: 'A baseball and bat',
		icon: 'Volleyball',
	},
	football: {
		text: 'Een voetbal',
		search: 'A soccer ball',
		icon: 'Volleyball',
	},
	swimming: {
		text: 'Een zwembril',
		search: 'Swim goggles',
		icon: 'Waves',
	},
	boxing: {
		text: 'Een paar bokshandschoenen',
		search: 'A pair of boxing gloves',
		icon: 'HandFist',
	},
	athletics: {
		text: 'Een finishvlag',
		search: 'A finish flag',
		icon: 'Flag',
	},
	archery: {
		text: 'Pijl en boog',
		search: 'A bow and arrow',
		icon: 'Target',
	},
	fitness: {
		text: 'Een halter',
		search: 'A dumbbell',
		icon: 'Dumbbell',
	},
	cars: {
		text: 'Een raceauto',
		search: 'A race car',
		icon: 'Car',
	},
	motorcycles: {
		text: 'Een motor',
		search: 'A motorcycle',
		icon: 'Motorbike',
	},
	'outdoor activities': {
		text: 'Een tent',
		search: 'A tent',
		icon: 'Tent',
	},
	band: {
		text: 'Een elektrische gitaar',
		search: 'An electric guitar',
		icon: 'Guitar',
	},
	'rock music': {
		text: 'Een elektrische gitaar',
		search: 'An electric guitar',
		icon: 'Guitar',
	},
	'classical music': {
		text: 'Een piano',
		search: 'A piano',
		icon: 'Piano',
	},
	idol: {
		text: 'Een microfoon',
		search: 'A microphone',
		icon: 'Mic',
	},
	acting: {
		text: 'Twee theatermaskers',
		search: 'Two theater masks',
		icon: 'Drama',
	},
	'musical theater': {
		text: 'Twee theatermaskers',
		search: 'Two theater masks',
		icon: 'Drama',
	},
	swordplay: {
		text: 'Een zwaard',
		search: 'A sword',
		icon: 'Sword',
	},
	samurai: {
		text: 'Een katana',
		search: 'A katana',
		icon: 'Sword',
	},
	ninja: {
		text: 'Een shuriken',
		search: 'A shuriken',
		icon: 'Star',
	},
	spearplay: {
		text: 'Een speer',
		search: 'A spear',
		icon: 'Swords',
	},
	guns: {
		text: 'Een pistool',
		search: 'A pistol',
		icon: 'Crosshair',
	},
	'martial arts': {
		text: 'Een gebalde vuist',
		search: 'A clenched fist',
		icon: 'HandFist',
	},
	assassins: {
		text: 'Een dolk',
		search: 'A dagger',
		icon: 'Sword',
	},
	'mahou shoujo': {
		text: 'Een toverstaf met ster',
		search: 'A magic wand with a star',
		icon: 'WandSparkles',
	},
	witch: {
		text: 'Een heksenhoed',
		search: 'A witch hat',
		icon: 'WandSparkles',
	},
	fairy: {
		text: 'Feeënvleugels',
		search: 'Fairy wings',
		icon: 'Sparkles',
	},
	dragons: {
		text: 'Een vuurspuwende draak',
		search: 'A fire-breathing dragon',
		icon: 'Flame',
	},
	dungeon: {
		text: 'Een schatkist',
		search: 'A treasure chest',
		icon: 'Box',
	},
	elf: {
		text: 'Spitse elfenoren',
		search: 'Pointy elf ears',
		icon: 'Ear',
	},
	angels: {
		text: 'Engelenvleugels met halo',
		search: 'Angel wings and a halo',
		icon: 'Feather',
	},
	ghost: {
		text: 'Een spook',
		search: 'A ghost',
		icon: 'Ghost',
	},
	exorcism: {
		text: 'Een papieren talisman',
		search: 'A paper talisman',
		icon: 'ScrollText',
	},
	curses: {
		text: 'Een papieren talisman',
		search: 'A paper talisman',
		icon: 'ScrollText',
	},
	vampire: {
		text: 'Een vleermuis voor de volle maan',
		search: 'A bat against a full moon',
		icon: 'Moon',
	},
	werewolf: {
		text: 'Een huilende wolf bij volle maan',
		search: 'A wolf howling at the full moon',
		icon: 'Moon',
	},
	zombie: {
		text: 'Een zombiehand uit de grond',
		search: 'A zombie hand rising from the ground',
		icon: 'Hand',
	},
	skeleton: {
		text: 'Een schedel',
		search: 'A skull',
		icon: 'Skull',
	},
	alchemy: {
		text: 'Een transmutatiecirkel',
		search: 'A transmutation circle',
		icon: 'Hexagon',
	},
	mermaid: {
		text: 'Een zeemeerminstaart',
		search: 'A mermaid tail',
		icon: 'Fish',
	},
	nekomimi: {
		text: 'Kattenoren',
		search: 'Cat ears',
		icon: 'Cat',
	},
	kemonomimi: {
		text: 'Dierenoren',
		search: 'Animal ears',
		icon: 'Cat',
	},
	space: {
		text: 'Een raket',
		search: 'A rocket',
		icon: 'Rocket',
	},
	'space opera': {
		text: 'Een ruimteschip',
		search: 'A spaceship',
		icon: 'Rocket',
	},
	robots: {
		text: 'Een robot',
		search: 'A robot',
		icon: 'Bot',
	},
	'real robot': {
		text: 'Een gigantische robot',
		search: 'A giant robot',
		icon: 'Bot',
	},
	'super robot': {
		text: 'Een gigantische robot',
		search: 'A giant robot',
		icon: 'Bot',
	},
	mecha: {
		text: 'Een gigantische robot',
		search: 'A giant robot',
		icon: 'Bot',
	},
	cyborg: {
		text: 'Een mechanische arm',
		search: 'A mechanical arm',
		icon: 'Cog',
	},
	steampunk: {
		text: 'Tandwielen',
		search: 'Gears',
		icon: 'Cog',
	},
	'artificial intelligence': {
		text: 'Een robothoofd',
		search: 'A robot head',
		icon: 'Bot',
	},
	'video games': {
		text: 'Een gamecontroller',
		search: 'A game controller',
		icon: 'Gamepad2',
	},
	'virtual world': {
		text: 'Een VR-bril',
		search: 'A VR headset',
		icon: 'Glasses',
	},
	'time manipulation': {
		text: 'Een zandloper',
		search: 'An hourglass',
		icon: 'Hourglass',
	},
	'time loop': {
		text: 'Een zandloper',
		search: 'An hourglass',
		icon: 'Hourglass',
	},
	astronomy: {
		text: 'Een telescoop',
		search: 'A telescope',
		icon: 'Telescope',
	},
	'software development': {
		text: 'Een laptop',
		search: 'A laptop',
		icon: 'Laptop',
	},
	pirates: {
		text: 'Een piratenvlag met doodshoofd',
		search: 'A pirate flag with a skull',
		icon: 'Skull',
	},
	vikings: {
		text: 'Een vikingschip',
		search: 'A Viking ship',
		icon: 'Sailboat',
	},
	ships: {
		text: 'Een zeilschip',
		search: 'A sailing ship',
		icon: 'Sailboat',
	},
	trains: {
		text: 'Een trein',
		search: 'A train',
		icon: 'TrainFront',
	},
	aviation: {
		text: 'Een vliegtuig',
		search: 'An airplane',
		icon: 'Plane',
	},
	circus: {
		text: 'Een circustent',
		search: 'A circus tent',
		icon: 'Tent',
	},
	food: {
		text: 'Een bord met eten',
		search: 'A plate of food',
		icon: 'UtensilsCrossed',
	},
	restaurant: {
		text: 'Een koksmuts',
		search: 'A chef\'s hat',
		icon: 'ChefHat',
	},
	medicine: {
		text: 'Een stethoscoop',
		search: 'A stethoscope',
		icon: 'Stethoscope',
	},
	photography: {
		text: 'Een camera',
		search: 'A camera',
		icon: 'Camera',
	},
	drawing: {
		text: 'Een potlood en schetsboek',
		search: 'A pencil and sketchbook',
		icon: 'Pencil',
	},
	writing: {
		text: 'Pen en papier',
		search: 'A pen and paper',
		icon: 'PenLine',
	},
	detective: {
		text: 'Een vergrootglas',
		search: 'A magnifying glass',
		icon: 'Search',
	},
	police: {
		text: 'Een politiebadge',
		search: 'A police badge',
		icon: 'Shield',
	},
	espionage: {
		text: 'Een zonnebril van een spion',
		search: 'A spy\'s sunglasses',
		icon: 'Glasses',
	},
	gambling: {
		text: 'Dobbelstenen',
		search: 'Dice',
		icon: 'Dice5',
	},
	'card battle': {
		text: 'Een speelkaart',
		search: 'A playing card',
		icon: 'Spade',
	},
	bar: {
		text: 'Een cocktailglas',
		search: 'A cocktail glass',
		icon: 'Wine',
	},
	cats: {
		text: 'Een kat',
		search: 'A cat',
		icon: 'Cat',
	},
	dogs: {
		text: 'Een hond',
		search: 'A dog',
		icon: 'Dog',
	},
};

// The thing for a tag or genre name in any case ("Music", "music"), or null when the tag has none.
export const findDrawableThing = (tag: string): DrawableThing | null => DRAWABLE_TAGS[tag.toLowerCase()] ?? null;
