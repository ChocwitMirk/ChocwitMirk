// Who is who, as the author has it: the reference sheet and the notes of 27 December 2026.
// model: a file in cast/. tall: metres. Someone with model null has not been modelled yet.
export const CAST = {
  // main characters
  milo: { model: 'milo', tall: 1.76, pace: 1.35, mouth: 1.658, role: "Willow's cousin, a mechanic", dog: 'Onyx' },
  callisto: { model: 'scavenger-2', tall: 1.74, pace: 1.25, role: 'A friend', dog: 'Pip' },
  nevar: { model: 'nevar', tall: 1.64, pace: 1.2, role: "The Crow Man. The Council's son, of the Crows" },
  atlas: { model: 'atlas-bot', tall: 1.25, pace: .8, role: "Dr. Elias's assistant" },
  elias: { model: 'elias-voss', tall: 1.80, pace: .95, role: 'Dr. Elias Voss, the doctor' },
  rick: { model: 'wanderer', tall: 1.70, pace: .82, role: 'Old Man Rick' },
  willow: { model: 'patch', tall: 1.70, pace: 1.2, role: 'The protagonist. A stand-in for now', standIn: true, dog: 'Margaux' },
  marvin: { model: null, tall: 2.45, pace: .95, role: "Uncle, a veteran. Almost a giant", dog: 'Bane' },
  lilly: { model: null, role: 'Aunt, a scientist', dog: 'Taro' }, elara: { model: null, role: "Callisto's sister", dog: 'Mesha' }, luna: { model: null, role: 'The Veiled Sister (cool)' }, solana: { model: null, role: 'The Veiled Sister (warm)' }, stonewell: { model: null, role: 'Dr. Stonewell (Finn), Council scientist' },
  // the city, the lab, beyond the walls
  police: { model: 'survivor-100k', tall: 1.88, pace: 1.0, role: 'Government police' }, scientist: { model: 'volt', tall: 1.78, pace: 1.1, role: 'A scientist from the lab' }, gang: { model: 'gang-member', tall: 1.84, pace: 1.05, role: 'A gang member, cloth over his face' },
  scavengerRed: { model: 'reclaimer', tall: 1.86, pace: 1.0, role: 'A scavenger from outside the walls' }, scavengerSpikes: { model: 'scavenger-1', tall: 1.80, pace: 1.1, role: 'A scavenger from outside the walls' },
  // passers-by
  bald: { model: 'weathered-sentinel', tall: 1.80, pace: 1.05 }, heavy: { model: 'heavy', tall: 1.86, pace: .90 }, redScarf: { model: 'survivor-10k', tall: 1.79, pace: 1.2 }, patch: { model: 'patch', tall: 1.70, pace: 1.2 }, oldWoman: { model: 'ashen-sentinel', tall: 1.64, pace: .78 },
};
export const PASSERSBY = ['bald', 'heavy', 'redScarf', 'patch', 'oldWoman'];
