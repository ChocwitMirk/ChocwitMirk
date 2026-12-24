// "The Midnight Case": the original hand-written mystery, kept as the regression fixture.
// The seven original discoveries keep their ids, wording and answer.
export function midnightCase() {
  return {
    id: 'midnight', seed: null, title: 'The Midnight Case', time: '11:47',
    intro: 'Lord Blackthorn was found at the foot of the gallery stairs, but he did not die there. Find who killed him, with what, where, and why.',
    victim: 'Lord Blackthorn',
    weapons: [{ id: 'brandy', name: 'Poisoned brandy' }, { id: 'bookend', name: 'Brass bookend' }, { id: 'knife', name: 'Kitchen knife' }],
    rooms: ['Library', 'Study', 'Dining Room', 'Ballroom'],
    motives: [{ id: 'inheritance', name: 'Family inheritance' }, { id: 'embezzlement', name: 'Conceal embezzlement' }, { id: 'jealousy', name: 'Jealousy' }],
    solution: { suspect: 'vale', weapon: 'bookend', room: 'Library', motive: 'embezzlement' },
    explain: 'Victor Vale murdered Lord Blackthorn in the library using a brass bookend to conceal his embezzlement.',
    items: [
      { id: 'letter', x: -13.7, z: 6.2, y: 0.94, room: 'Study', prop: 'paper', title: 'Unsent letter', text: 'Lord Blackthorn planned to expose his solicitor, Victor Vale, for embezzlement. The letter is dated tonight.', detail: 'The last line trails off. He was called away before he could sign it.', facts: [{ k: 'motiveIn', ids: ['embezzlement'] }] },
      { id: 'glass', x: 10.8, z: 0.55, y: 0.96, room: 'Dining Room', prop: 'glass', title: 'Untouched glass', text: 'A glass of brandy was left untouched. The medical note confirms the victim had not been poisoned.', detail: 'No residue, no odd smell. Whoever poured this never came back for it.', facts: [{ k: 'weaponIn', ids: ['bookend', 'knife'] }] },
      { id: 'clock', x: -11.4, z: -8.2, y: 0.94, room: 'Library', prop: 'clock', title: 'Stopped mantel clock', text: 'The library clock stopped at 11:47. A fresh impact mark is visible beside its base.', detail: 'The mark is square-edged, about the width of a heavy book stand.', facts: [{ k: 'roomIn', ids: ['Library'] }] },
      { id: 'weight', x: -9, z: -10.8, y: 0.12, room: 'Library', prop: 'bookend', title: 'Brass bookend', text: 'A heavy brass bookend lies under the library settee. It matches the impact mark, and Victor Vale’s monogram is etched underneath.', detail: 'It has been wiped with a silk handkerchief. A few pale threads remain in the hinge.', facts: [{ k: 'weaponIn', ids: ['bookend'] }] },
      { id: 'receipt', x: 10.2, z: -8.4, y: 0.94, room: 'Kitchen', prop: 'paper', title: 'Kitchen receipt', text: 'The cook was signing a delivery receipt at 11:47. Two staff signatures confirm the time.', detail: 'The ink matches the kitchen pen, and the delivery stamp is genuine.', facts: [{ k: 'present', who: 'cook', room: 'Kitchen' }] },
    ],
    suspects: [
      { id: 'finch', name: 'Mr. Finch', role: 'Butler', room: 'Grand Gallery', x: 0.95, z: -4.3, look: { coat: 0x33424a, hat: 'none', hair: 'side', hairColor: 0x9a9a98, skin: 0xe6c19a, extra: 'moustache' }, topics: {
        alibi: { text: '“At a quarter to midnight I saw Mr. Vale leaving the library in a hurry. The cook was in the kitchen, and Lady Blackthorn was with me.”', facts: [{ k: 'claim', who: 'finch', room: 'Grand Gallery' }, { k: 'with', by: 'finch', who: 'lady' }, { k: 'saw', by: 'finch', who: 'vale', room: 'Library' }] },
        seen: { text: '“A crash first, like a clock going over. Then footsteps. I have polished that library for thirty years, I know its sounds.”' },
        gossip: { text: '“A butler does not gossip. But his lordship asked me twice this week where Mr. Vale kept the account books.”' },
        about: { text: '“Thirty years in service. I intended to retire in the spring.”' } }, confront: {} },
      { id: 'lady', name: 'Lady Blackthorn', role: 'Widow', room: 'Ballroom', x: 10.2, z: 7.3, look: { coat: 0x8f4f64, hat: 'cloche', hair: 'bob', hairColor: 0x4a2f28, skin: 0xf0cfae, extra: 'pearls', skirt: true }, topics: {
        alibi: { text: '“Victor was furious when he learned that my husband had discovered the missing money. I heard the library clock fall while I was speaking to Finch.”', facts: [{ k: 'claim', who: 'lady', room: 'Grand Gallery' }, { k: 'with', by: 'lady', who: 'finch' }] },
        seen: { text: '“The library door banged. I thought nothing of it. My husband was forever slamming that door.”' },
        gossip: { text: '“Everyone will say I wanted the inheritance. The house is mortgaged to the chimneys, detective. There is no inheritance.”' },
        about: { text: '“We were married nineteen years. I was fond of him on most of the days.”' } }, confront: {} },
      { id: 'vale', name: 'Victor Vale', role: 'Solicitor', room: 'Billiard Room', x: -7.4, z: -2.2, look: { coat: 0x4c5872, hat: 'none', hair: 'slick', hairColor: 0x2a2220, skin: 0xe2b48c, extra: 'glasses' }, topics: {
        alibi: { text: '“I was right here all evening, practising my break shot. Alone, before you ask. Nobody can say otherwise.”', facts: [{ k: 'claim', who: 'vale', room: 'Billiard Room' }] },
        seen: { text: '“Nothing whatsoever. These walls are very thick.”' },
        gossip: { text: '“Ask Lady Blackthorn. Wives inherit. Solicitors merely send bills.”' },
        about: { text: '“I have managed the family accounts for eleven years. They are in perfect order. Perfect.”' } },
        confront: { letter: { text: '“That letter is slander! He never sent it. I mean… how would I know whether he sent it?”' }, weight: { text: 'Vale goes pale. “My bookend? I gave that to him years ago. Anyone could have used it.” He will not look at you.' }, clock: { text: '“It is an old clock. Old clocks stop.” He is sweating.' } } },
      { id: 'cook', name: 'The cook', role: 'Kitchen', room: 'Kitchen', x: 7, z: -6.2, look: { coat: 0xe4dccb, hat: 'chef', hair: 'bun', hairColor: 0x7a4a2c, skin: 0xc68e66, extra: 'apron' }, topics: {
        alibi: { text: '“In my kitchen, signing for the fish. Midnight deliveries, in this weather! The receipt is on the counter.”', facts: [{ k: 'claim', who: 'cook', room: 'Kitchen' }] },
        seen: { text: '“All my knives are where they belong. I counted them. I always count them.”' },
        gossip: { text: '“He sent back my soup on Tuesday. If that were a motive, I would have run out of guests by now.”' },
        about: { text: '“I came for one summer and stayed twelve years. The pantry is excellent.”' } }, confront: { receipt: { text: '“There! Two signatures. I told you so.”' } } },
    ],
  };
}
