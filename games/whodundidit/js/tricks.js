// Dirty Trick cards. Data only: the effects live in js/net/room.js so the match host decides.
// target: 'rival' | 'room' | 'suspect+rival' | null. hostile cards can be bounced by Return to Sender.
export const CARDS = {
  sticky: { name: 'Sticky Fingers', icon: 'eye', target: 'rival', hostile: true, text: 'Peek at the page a rival has open for 5 seconds.' },
  return: { name: 'Return to Sender', icon: 'return', target: null, secs: 90, text: 'The next trick aimed at you bounces back.' },
  tip: { name: 'Anonymous Tip', icon: 'letter', target: 'rival', hostile: true, text: 'Slip a rival a false tip. A close look exposes it.' },
  lockdown: { name: 'Police Lockdown', icon: 'lock', target: 'room', secs: 25, text: 'Seal one room to rivals for 25 seconds.' },
  bribe: { name: 'Bribery', icon: 'coin', target: 'suspect+rival', secs: 40, hostile: true, text: 'One suspect refuses to talk to a rival for 40 seconds.' },
  inside: { name: 'Inside Contact', icon: 'pin', target: null, secs: 60, text: 'Learn where a clue you have not found is hidden.' },
  photo: { name: 'Photographic Memory', icon: 'camera', target: null, text: 'Keep a copy of the last page you peeked at.' },
  confidential: { name: 'Case Confidential', icon: 'shield', target: null, secs: 90, text: 'Nobody can peek at your notebook for 90 seconds.' },
  herring: { name: 'Red Herring', icon: 'fish', target: null, secs: 90, text: 'Plant a false clue where you stand. A close look exposes it.' },
  double: { name: 'Double Trouble', icon: 'double', target: null, text: 'Your next two cards ignore the waiting time.' },
};
export const HAND_LIMIT = 3, CARD_COOLDOWN = 12, CLUES_PER_CARD = 3, PEEK_SECS = 5;
export const FALSE_TIPS = [
  s => `“${s} was seen burying something in the conservatory.”`, s => `“Ask ${s} about the second will.”`,
  s => `“${s} has a key to every room in the house.”`, s => `“${s} paid the doctor to change the time of death.”`,
];
