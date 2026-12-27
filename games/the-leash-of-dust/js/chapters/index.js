// Thirty-three chapter slots. Titles 1-18 come from the design brief. 19-33 stay empty until the author approves them.
const T = ['The Last Light', 'The Static Between Us', 'Echoes in the Static', 'Pins and Needles', 'After the Cold', 'Shadows in the Dust', 'Echoes in the Dark', 'Beneath the Ash', 'Stairwell Witness', 'The Crow’s Nest', 'Frequency of the Flock', 'Ash and Feathers', 'Static Veins', 'Ashes and Echoes', 'Tea and Warnings', 'The Compass That Shouldn’t Turn', 'The Variable of Vengeance', 'The Language of Dust'];
export const CHAPTERS = Array.from({ length: 33 }, (_, i) => ({ n: i + 1, id: 'ch' + String(i + 1).padStart(2, '0'), title: T[i] || 'Reserved', load: null, points: [] }));
// To add a chapter: write js/chapters/chNN/index.js and point its slot here.
const add = (n, load, points) => Object.assign(CHAPTERS[n - 1], { load, points });
add(1, () => import('./ch01/index.js'), [['start', 'The underground'], ['pump', 'The pump room'], ['tunnel', 'The long tunnel'], ['home', 'Home']]);
add(2, () => import('./ch02/index.js'), [['street', 'Outside'], ['garage', 'The garage'], ['shadow', 'Shadow hour']]);
export const VISION = { id: 'vision', title: 'The consciousness scene', load: () => import('./vision/index.js') };
