/* GCA V1 campaign missions. Act 1 is playable. Acts 2-6 are stubs the runtime can list and lock. */
(function (root) {
  const M = [];

  M.push({
    id: 'unmarked',
    act: 1,
    title: 'Unmarked',
    summary: 'Find out why your childhood file is gone.',
    stub: false,
    prerequisites: [],
    start: { site: 'records', marker: true },
    npcs: [
      { id: 'clerk', name: 'Dana Holt', site: 'records', look: { shirt: '#dee2e6', pants: '#343a40', shoes: '#212529' } },
    ],
    objectives: [
      { id: 'goto-records', type: 'goto', site: 'records', radius: 8, text: 'Go to the city records annex' },
      { id: 'talk-clerk', type: 'talk', npc: 'clerk', text: 'Ask Dana Holt about your file' },
      { id: 'read-terminal', type: 'interact', site: 'terminal', radius: 3.2, label: 'Check the records terminal', text: 'Read the terminal by the desk' },
      { id: 'see-camera', type: 'interact', site: 'camera', radius: 3.4, label: 'Look at the security monitor', text: 'Look at the security monitor' },
    ],
    dialogue: {
      clerk: [
        { who: 'Dana Holt', text: 'Records annex. If you are here for a birth card, take a number. The machine is out of paper.' },
        { who: 'You', text: 'I need my childhood file. School, clinic, anything with my name on it.' },
        { who: 'Dana Holt', text: 'Then you already know more than the drawer does. Your years before sixteen are a blank. Not lost. Blank.' },
        { who: 'You', text: 'Files do not go blank.' },
        { who: 'Dana Holt', text: 'These did, after a city operation nobody will name. The terminal still has the wipe stamp. Look yourself. And do not quote me.' },
      ],
      terminal: [
        { who: 'Terminal', text: 'QUERY: childhood record. RESULT: NO LIVING FILE. NOTE: purged under municipal order, classified. Clerk initials: withheld.' },
      ],
      camera: [
        { who: 'Monitor', text: 'The last clip on this camera is a still of an empty hall. The clock in the corner reads 03:16.' },
      ],
    },
    rewards: { bucks: 80, xp: 40 },
    world: { flags: { recordsSeen: true } },
    next: 'still-water',
  });

  M.push({
    id: 'still-water',
    act: 1,
    title: 'Still Water',
    summary: 'Meet the man waiting at the abandoned reservoir.',
    stub: false,
    prerequisites: ['unmarked'],
    start: { site: 'reservoir', marker: true },
    npcs: [
      { id: 'mentor', name: 'Cal Reed', site: 'reservoir', look: { shirt: '#4a6741', pants: '#3d3428', shoes: '#2b2118' } },
    ],
    objectives: [
      { id: 'goto-res', type: 'goto', site: 'reservoir', radius: 14, text: 'Find the abandoned reservoir' },
      { id: 'talk-mentor', type: 'talk', npc: 'mentor', text: 'Talk to the man at the water' },
      { id: 'wade', type: 'goto', site: 'water', radius: 5, text: 'Walk down to the still water' },
      { id: 'talk-after', type: 'talk', npc: 'mentor', text: 'Hear Cal out' },
    ],
    dialogue: {
      mentor: [
        { who: 'Cal Reed', text: 'You came. Most people hear reservoir and keep driving.' },
        { who: 'You', text: 'A clerk said my file was wiped. She said someone might be waiting here.' },
        { who: 'Cal Reed', text: 'I used to keep the pumps. Then the city shut the water off and left the basin. Walk down to it. Get your hands wet. Then we talk about the rest.' },
      ],
      mentorAfter: [
        { who: 'Cal Reed', text: 'Good. The city likes people who stay dry and quiet. You are done being that for a minute.' },
        { who: 'Cal Reed', text: 'You will need a car, a shop, and a sense of who owns which street. I left a note on the jobs board in your head: drive, buy something ordinary, and look at a crew without starting a war.' },
        { who: 'Cal Reed', text: 'Come back to the streets. I will not follow you in. People already watch this water.' },
      ],
    },
    rewards: { bucks: 120, xp: 60 },
    world: { flags: { metMentor: true } },
    next: 'open-roads',
  });

  M.push({
    id: 'open-roads',
    act: 1,
    title: 'Open Roads',
    summary: 'Learn the city the way it actually works.',
    stub: false,
    prerequisites: ['still-water'],
    start: { site: 'city', marker: false },
    npcs: [],
    objectives: [
      { id: 'drive', type: 'flag', flag: 'drove', text: 'Get in a car and drive' },
      { id: 'shop', type: 'flag', flag: 'shopped', text: 'Buy something at a shop or cart' },
      { id: 'faction', type: 'goto', site: 'crew', radius: 12, text: 'Walk the crew corner and look around' },
      { id: 'explore', type: 'flag', flag: 'explored', text: 'Cover some ground on foot or wheels' },
    ],
    dialogue: {
      start: [
        { who: 'Cal Reed', text: 'The city teaches the rest. Drive. Spend a little. See who watches which corner. Come back alive.' },
      ],
    },
    rewards: { bucks: 150, xp: 80 },
    world: { flags: { streetsKnown: true } },
    next: 'dry-ground',
  });

  M.push({
    id: 'dry-ground',
    act: 1,
    title: 'Dry Ground',
    summary: 'You are left outside the city with almost nothing.',
    stub: false,
    prerequisites: ['open-roads'],
    start: { site: 'wild', marker: true },
    npcs: [],
    objectives: [
      { id: 'arrive', type: 'goto', site: 'wild', radius: 18, text: 'Reach the dry ground outside the city' },
      { id: 'water', type: 'interact', site: 'wildWater', radius: 3.5, label: 'Drink from the seep', text: 'Find water' },
      { id: 'food', type: 'interact', site: 'wildFood', radius: 3.5, label: 'Take the leftover food', text: 'Find food' },
      { id: 'shelter', type: 'goto', site: 'shelter', radius: 6, text: 'Reach the lean-to' },
      { id: 'road', type: 'goto', site: 'roadBack', radius: 12, text: 'Find the road back toward the city' },
    ],
    dialogue: {
      start: [
        { who: 'Radio', text: 'A thin voice on a stolen set: they dumped you past the last streetlight. Walk. There is water if you look. There is a road if you last.' },
      ],
    },
    rewards: { bucks: 200, xp: 100 },
    world: { flags: { survivedWild: true } },
    next: 'the-offer',
    survival: true,
  });

  M.push({
    id: 'the-offer',
    act: 1,
    title: 'The Offer',
    summary: 'A powerful crew wants your loyalty.',
    stub: false,
    prerequisites: ['dry-ground'],
    start: { site: 'boss', marker: true },
    npcs: [
      { id: 'boss', name: 'Victor Sable', site: 'boss', look: { shirt: '#1a1a1a', pants: '#1a1a1a', shoes: '#111', shine: '#3d2b1f' } },
      { id: 'guard', name: 'Sable guard', site: 'bossGuard', look: { shirt: '#343a40', pants: '#212529', shoes: '#111' } },
    ],
    objectives: [
      { id: 'goto-boss', type: 'goto', site: 'boss', radius: 10, text: 'Go to the meeting Victor Sable named' },
      { id: 'hear', type: 'talk', npc: 'boss', text: 'Hear the offer' },
      { id: 'refuse', type: 'choice', text: 'Give him your answer' },
    ],
    dialogue: {
      boss: [
        { who: 'Victor Sable', text: 'You walked out of the dry ground. People noticed. I notice useful people.' },
        { who: 'Victor Sable', text: 'Work with me and the city opens. Money enough to buy the block you sleep on. Influence enough that clerks stop losing files. Control enough that no crew touches you.' },
        { who: 'You', text: 'And if I say no?' },
        { who: 'Victor Sable', text: 'Then you stay ordinary. Ordinary people get stepped on. I am offering you the boot, not the neck.' },
      ],
      refuse: [
        { who: 'You', text: 'Keep the money. Keep the influence. I am not yours.' },
        { who: 'Victor Sable', text: 'Then walk. Remember I asked nicely once.' },
      ],
      hearMore: [
        { who: 'Victor Sable', text: 'Take a night. Look at the towers. Then come back and say yes like an adult.' },
      ],
    },
    choices: [
      { id: 'refuse', label: 'Refuse the offer', complete: true },
      { id: 'later', label: 'Not yet', complete: false },
    ],
    rewards: { bucks: 0, xp: 120 },
    world: { flags: { refusedOffer: true, act1Done: true } },
    next: null,
  });

  M.push({
    id: 'night-shift',
    act: 1,
    title: 'Night Shift',
    summary: 'Optional: walk a clerk home after the annex closes.',
    stub: false,
    optional: true,
    prerequisites: ['unmarked'],
    start: { site: 'records', marker: true },
    npcs: [
      { id: 'clerk2', name: 'Dana Holt', site: 'records', look: { shirt: '#dee2e6', pants: '#343a40', shoes: '#212529' } },
    ],
    objectives: [
      { id: 'talk', type: 'talk', npc: 'clerk2', text: 'Ask Dana if she wants company on the walk' },
      { id: 'escort', type: 'goto', site: 'city', radius: 20, text: 'Walk with her toward the lit streets' },
    ],
    dialogue: {
      clerk2: [
        { who: 'Dana Holt', text: 'You again. Fine. Walk me to the corner with the lights. After that you never saw me.' },
      ],
    },
    rewards: { bucks: 60, xp: 25 },
    world: { flags: { helpedClerk: true }, reputation: { citizens: 1 } },
    next: null,
  });

  const stubs = [
    ['rex-meet', 2, 'Heavy Work', 'Meet the demolitions expert.', 'rex'],
    ['nia-meet', 2, 'Dead Air', 'Meet the hacker who still has a copy.', 'nia'],
    ['juno-meet', 2, 'Night Line', 'Meet the street racer.', 'juno'],
    ['marcus-meet', 2, 'Old Badge', 'Meet the former police officer.', 'marcus'],
    ['lena-meet', 2, 'Low Tide', 'Meet the smuggler.', 'lena'],
    ['ellis-meet', 2, 'Night Ward', 'Meet the medic.', 'ellis'],
    ['brick-meet', 2, 'Open Crate', 'Meet the weapons dealer.', 'brick'],
    ['tess-meet', 2, 'One More Mile', 'Meet the mechanic.', 'tess'],
    ['adrian-meet', 2, 'Dead Drop', 'Meet the intelligence operative.', 'adrian'],
    ['riley-meet', 2, 'Killed Piece', 'Meet the investigative journalist.', 'riley'],
    ['kit-meet', 2, 'Quiet Entry', 'Meet the professional thief.', 'kit'],
    ['vince-meet', 2, 'Open Ear', 'Meet the informant.', 'vince'],
    ['supply-run', 3, 'Supply Run', 'Take a shipment of essentials and get it to the low blocks.', null],
    ['against-the-current', 3, 'Against the Current', 'A night rescue across a flooded district.', null],
    ['dead-on-paper', 3, 'Dead on Paper', 'Find someone the city already listed as gone.', null],
    ['false-charity', 3, 'False Charity', 'Look into a celebrated charity.', null],
    ['second-chance', 3, 'Second Chance', 'Help someone the streets already judged.', null],
    ['broken-systems', 3, 'Broken Systems', 'Get a neighborhood out from under a crew.', null],
    ['the-gathering', 3, 'The Gathering', 'Get rival crews in one room without a war.', null],
    ['the-table', 4, 'The Table', 'The crew meets to plan the next move.', null],
    ['the-setup', 4, 'The Setup', 'The job goes wrong in a way that feels arranged.', null],
    ['the-denial', 4, 'The Denial', 'People who knew you start saying they did not.', null],
    ['the-charge', 5, 'The Charge', 'The city puts your name on the trouble.', null],
    ['the-fall', 5, 'The Fall', 'A public end, and a city that believes it.', null],
    ['three-days', 5, 'Three Days', 'The streets change while you are gone.', null],
    ['the-return', 6, 'The Return', 'You come back. Not everyone can explain how.', null],
    ['reconnect', 6, 'Reconnect', 'Find who is left.', null],
    ['dismantle', 6, 'Dismantle', 'Take the machine apart. Do not sit in its chair.', null],
  ];

  for (const [id, act, title, summary, companion] of stubs) {
    M.push({
      id, act, title, summary,
      stub: true,
      prerequisites: act === 2 ? ['the-offer'] : act === 3 ? ['vince-meet'] : act === 4 ? ['the-gathering'] : act === 5 ? ['the-denial'] : ['three-days'],
      companion: companion || undefined,
      objectives: [{ id: 'stub', type: 'stub', text: 'This chapter is not in the city yet.' }],
      rewards: { bucks: 0, xp: 0 },
      next: null,
    });
  }

  root.GCA_CAMPAIGN_MISSIONS = M;
})(typeof window !== 'undefined' ? window : globalThis);
