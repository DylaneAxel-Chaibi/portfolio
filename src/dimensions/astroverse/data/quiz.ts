export interface QuizQuestion {
  q: string;
  o: string[];
  a: number;
  e: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    q: 'How much time passes on Earth for every 1 hour spent on Miller’s Planet?',
    o: ['7 months', '7 years', '23 years', '70 years'],
    a: 1,
    e: 'Because Miller’s Planet orbits so close to Gargantua’s event horizon, gravitational time dilation stretches 1 surface hour into 7 Earth years.',
  },
  {
    q: 'What causes the giant mountain-like waves on Miller’s Planet?',
    o: [
      'Submarine volcanoes',
      'Gargantua’s immense tidal gravity',
      'Supersonic polar winds',
      'Frequent asteroid impacts',
    ],
    a: 1,
    e: 'Miller’s Planet is covered in a shallow global ocean pulled into 1,200-meter tidal bulges by Gargantua’s gravity.',
  },
  {
    q: 'Why did Dr. Mann transmit false habitability data from his planet?',
    o: [
      'His sensors were damaged by ice',
      'He wanted to be rescued from isolation',
      'A solar flare corrupted the beacon',
      'He confused ammonia with oxygen',
    ],
    a: 1,
    e: 'Mann’s Planet is a frozen, ammonia-choked world; Dr. Mann faked positive readings hoping a crew would come save him.',
  },
  {
    q: 'Which world in the Gargantua system actually has a breathable atmosphere?',
    o: [
      'Miller’s Planet',
      'Mann’s Planet',
      'Edmunds’ Planet',
      'Pantagruel',
    ],
    a: 2,
    e: 'Edmunds’ Planet has breathable air, moderate temperatures, and minimal time dilation—making it humanity’s new home.',
  },
  {
    q: 'Why does Gargantua’s accretion disk appear both above and below the black hole?',
    o: [
      'It has two perpendicular rings',
      'Extreme gravitational lensing bends light from behind it',
      'Ice crystals in the Endurance’s windows refract it',
      'Pantagruel illuminates its poles',
    ],
    a: 1,
    e: 'Gargantua’s intense gravity curves light from the back half of the flat disk over the top and bottom of the shadow.',
  },
  {
    q: 'What type of cylindrical space habitat is Cooper Station modeled after?',
    o: [
      'An O’Neill cylinder rotating for artificial gravity',
      'A stationary lunar dome',
      'A solar-sail tether',
      'A hollow asteroid mine',
    ],
    a: 0,
    e: 'Cooper Station is a massive rotating O’Neill cylinder with curved interior landscapes and docking bays along its central axis.',
  },
];