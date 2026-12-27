// Every written line in Chapter 2, kept apart from the code so the author can replace it.
// STATUS: from the author's manuscript, folder "Latest/Canon", Chapter 2 of 2 November 2025. Spoken lines are word for word; words on the walls are trimmed from the narration.
// Signs, posters and the labels on objects are still placeholders.
export default {
  status: 'manuscript', voice: 'WILLOW', milo: 'MILO',
  title: 'The Static|Between Us',
  words: { wall: 'This place isn’t a dome,|not really.', window: 'Its past buried|beneath layers of neglect.', drone: 'One of those old war machines,|still circling.', needle: 'It never settles.', symbol: 'Maybe a symbol.|Maybe nothing.', roof: 'Nobody mentions|or speaks of him.|Not if they want to sleep.', sunset: 'I somehow have a faint memory|of watching one with my mother.', bond: 'Some days,|it feels more like a chain.' },
  walk: { slow: 'Slow down. You didn’t have to come.', wanted: 'You wanted to walk.', patrol: 'Patrol’s near.' },
  // [who, line]. Who: m Milo, w Willow, l what comes down the link from Margaux, t Willow's thought
  meet: [['m', 'Willow!'], ['w', 'Don’t come running up at me like that! You’ll scare Margaux!'], ['m', 'Margaux, huh? If she’s scared, you’re scared; if you’re scared, she’s scared. That’s how it works.'], ['w', 'Thanks for the lesson about my own brain, Professor Howard.']],
  stroll: [['m', 'Curfew’s soon. What are you doing out here?'], ['w', 'Walking. You?'], ['m', 'Heard the drones. Thought I’d check.'], ['tik'], ['m', 'You know there is another city in Antarctica? They call it a dome too. I think it’s Dome 3. Doesn’t make sense—the city is carved into caves under the ice. It’s not an actual dome either.'], ['w', 'You’re such a nerd! Always with the random facts.'], ['growl'], ['l', 'He’s nervous.'], ['t', 'Yeah, I know. He is saying random facts to distract us, just as he does his parents.'], ['w', 'Let’s head back.']],
  glitch: { name: 'Margaux?', head: 'Agh, my head!' },
  after: [['m', 'What the hell was that about?'], ['w', 'Oh, I’m perfectly fine, thanks for asking.'], ['push'], ['w', 'Let’s get back home before curfew’s up.'], ['m', 'Yeah, let’s get back. I don’t want to piss my dad off again.']],
  subs: { cityhum: '[Loudspeakers murmur along the street]', drone: '[A drone hums overhead]', gone: '[The chip pulses once, twice, then goes dead]', whines: '[Margaux whines, high and desperate]', back: '[A pop at the back of your head]', tik: '[tik, tik, tik. Like a beak tapping on tin.]', growl: '[Margaux growls low]', crows: '[A murder of crows takes off from the rooftops]' },
  link: { name: 'MARGAUX' }, crow: '[A crow calls from the rooftops]',
  things: { compass: { title: 'A compass', text: 'The needle drifts and never settles. They say the poles are reversed.' }, notice: { title: 'A Council notice', text: 'Curfew. Approved subjects only. Placeholder wording.' }, tin: { title: 'A toy car', text: 'Someone painted the number seven on it by hand.' } },
  signs: ['REPAIRS', 'BREAD', 'RADIO PARTS', 'TAILOR', 'LENDING LIBRARY', 'CLOSED'], posters: ['COUNCIL OF DOME 7', 'CURFEW', 'APPROVED SUBJECTS ONLY', 'KEEP THE BOND'],
};
