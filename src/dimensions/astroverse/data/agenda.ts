export interface AgendaItem {
  time: string;
  title: string;
  desc: string;
}

export interface AgendaDay {
  day: string;
  items: AgendaItem[];
}

export const COOPER_STATION_AGENDA: AgendaDay[] = [
  {
    day: 'Day 1 — Ignition & Exploration',
    items: [
      {
        time: '09:00',
        title: 'Crew Check-In & Boarding',
        desc: 'Badge verification, squadron pairing, and telemetry clearance at Bay 01.',
      },
      {
        time: '09:30',
        title: 'Introduction & Mission Briefing',
        desc: 'Opening keynote, problem tracks reveal, and rules of engagement.',
      },
      {
        time: '10:00',
        title: 'Starting the Hackathons',
        desc: 'Engines hot — official 36-hour coding and prototyping countdown begins.',
      },
      {
        time: '13:00',
        title: 'Orbital Refuel (Lunch)',
        desc: 'Mess hall rations served across the main centrifuge deck.',
      },
      {
        time: '16:30',
        title: 'Deep-Space Tech Workshop',
        desc: 'Interactive 3D telemetry, AI navigation, and rapid UI prototyping.',
      },
      {
        time: '20:00',
        title: 'Midnight Gravity Checkpoint',
        desc: 'Mentor office hours and initial prototype architecture review.',
      },
    ],
  },
  {
    day: 'Day 2 — Slingshot & Finale',
    items: [
      {
        time: '09:00',
        title: 'Morning Telemetry Sync',
        desc: 'Coffee, progress check-ins, and pitch deck preparation.',
      },
      {
        time: '12:00',
        title: 'Code Freeze & Submission',
        desc: 'All repositories locked and mission logs uploaded to Cooper Station.',
      },
      {
        time: '14:00',
        title: 'Live Demos & Judging',
        desc: 'Squadrons present their builds before the Mission Command panel.',
      },
      {
        time: '17:00',
        title: 'Awards & Closing Ceremony',
        desc: 'Winners crowned and launch clearance granted for Edmunds’ Planet.',
      },
    ],
  },
];