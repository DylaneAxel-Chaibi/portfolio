// Zone positions are placeholders: move them to real spots inside your castle.
export const ZONES = [
  {
    id: 'about',
    title: 'About',
    color: '#7dd3fc',
    position: [6, 0, 0],
    paragraphs: [
      'Hi, I am Your Name, a developer who loves building interactive, creative experiences for the web.',
      'Replace this text with a short bio: what you do, what you care about, and what you are looking for next.',
    ],
  },
  {
    id: 'projects',
    title: 'Projects',
    color: '#f0abfc',
    position: [-6, 0, 0],
    items: [
      { title: 'Project One', text: 'A short description of what it does and the problem it solves.', tags: ['React', 'Three.js'] },
      { title: 'Project Two', text: 'Another placeholder project with a one-line impact statement.', tags: ['Node', 'PostgreSQL'] },
      { title: 'Project Three', text: 'A third project showcasing a different skill set.', tags: ['Python', 'ML'] },
    ],
  },
  {
    id: 'skills',
    title: 'Skills',
    color: '#86efac',
    position: [0, 0, 6],
    items: [
      { title: 'Frontend', text: 'Building fast, accessible interfaces.', tags: ['React', 'Tailwind', 'Three.js', 'TypeScript'] },
      { title: 'Backend', text: 'APIs, data modeling, and deployment.', tags: ['Node.js', 'Express', 'SQL'] },
      { title: 'Tools', text: 'Everyday workflow.', tags: ['Git', 'Docker', 'Linux', 'Figma'] },
    ],
  },
  {
    id: 'contact',
    title: 'Contact',
    color: '#fcd34d',
    position: [0, 0, -6],
    paragraphs: ['Want to work together or just say hi? Reach out through any of the links below.'],
    links: [
      { label: 'Email', href: 'mailto:you@example.com' },
      { label: 'GitHub', href: 'https://github.com/your-username' },
      { label: 'LinkedIn', href: 'https://linkedin.com/in/your-username' },
    ],
  },
]