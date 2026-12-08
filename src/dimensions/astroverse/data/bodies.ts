export type BodyId =
  | 'station'
  | 'gargantua'
  | 'miller'
  | 'mann'
  | 'edmunds'
  | 'pantagruel';

export interface ProjectShowcase {
  title: string;
  tagline: string;
  role: string;
  year: string;
  status: 'LIVE' | 'DEPLOYED' | 'RESEARCH' | 'IN DEVELOPMENT';
  summary: string;
  techStack: string[];
  highlights: string[];
  metrics?: { label: string; value: string }[];
  liveUrl?: string;
  repoUrl?: string;
  previewImage?: string;
}

export interface CelestialBodyData {
  id: BodyId;
  n: string;
  lx: number;
  r: number;
  oa: number;
  oe: number;
  P: number;
  inc: number;
  tilt: number;
  spin: number;
  station?: boolean;
  disk?: boolean;
  star?: boolean;
  atmoCol?: [number, number, number];
  project: ProjectShowcase;
}

const svgUri = (svg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;

const MOCKUPS = {
  habitat: svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#070d1f"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </linearGradient>
        <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="100%" stop-color="#818cf8"/>
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#bg)"/>
      <g opacity="0.14" stroke="#94a3b8" stroke-width="1">
        <line x1="0" y1="60" x2="640" y2="60"/><line x1="0" y1="120" x2="640" y2="120"/>
        <line x1="0" y1="180" x2="640" y2="180"/><line x1="0" y1="240" x2="640" y2="240"/>
        <line x1="160" y1="0" x2="160" y2="360"/><line x1="320" y1="0" x2="320" y2="360"/>
        <line x1="480" y1="0" x2="480" y2="360"/>
      </g>
      <rect x="28" y="26" width="150" height="308" rx="12" fill="#0b1224" stroke="#1e293b"/>
      <circle cx="52" cy="52" r="6" fill="#38bdf8"/>
      <rect x="68" y="47" width="84" height="10" rx="5" fill="#e2e8f0" opacity="0.85"/>
      <rect x="44" y="84" width="118" height="28" rx="7" fill="#38bdf8" opacity="0.18"/>
      <rect x="54" y="94" width="76" height="8" rx="4" fill="#38bdf8"/>
      <rect x="44" y="124" width="118" height="24" rx="6" fill="#1e293b" opacity="0.6"/>
      <rect x="44" y="158" width="118" height="24" rx="6" fill="#1e293b" opacity="0.6"/>
      <rect x="44" y="192" width="118" height="24" rx="6" fill="#1e293b" opacity="0.6"/>
      <rect x="196" y="26" width="416" height="92" rx="12" fill="#0b1224" stroke="#1e293b"/>
      <circle cx="246" cy="72" r="24" fill="none" stroke="#1e293b" stroke-width="6"/>
      <circle cx="246" cy="72" r="24" fill="none" stroke="#38bdf8" stroke-width="6" stroke-dasharray="115 40"/>
      <rect x="292" y="54" width="120" height="12" rx="6" fill="#f8fafc"/>
      <rect x="292" y="76" width="180" height="8" rx="4" fill="#64748b"/>
      <rect x="506" y="54" width="82" height="34" rx="8" fill="#38bdf8" opacity="0.2" stroke="#38bdf8"/>
      <rect x="196" y="134" width="200" height="200" rx="12" fill="#0b1224" stroke="#1e293b"/>
      <path d="M216 286 Q256 210 296 244 T376 184" fill="none" stroke="url(#accent)" stroke-width="4" stroke-linecap="round"/>
      <rect x="216" y="156" width="90" height="10" rx="5" fill="#cbd5e1"/>
      <rect x="412" y="134" width="200" height="200" rx="12" fill="#0b1224" stroke="#1e293b"/>
      <rect x="432" y="156" width="104" height="10" rx="5" fill="#cbd5e1"/>
      <rect x="432" y="186" width="160" height="14" rx="7" fill="#1e293b"/>
      <rect x="432" y="186" width="132" height="14" rx="7" fill="#38bdf8"/>
      <rect x="432" y="218" width="160" height="14" rx="7" fill="#1e293b"/>
      <rect x="432" y="218" width="148" height="14" rx="7" fill="#818cf8"/>
      <rect x="432" y="250" width="160" height="14" rx="7" fill="#1e293b"/>
      <rect x="432" y="250" width="110" height="14" rx="7" fill="#f5b963"/>
    </svg>
  `),
  astroverse: svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
      <defs>
        <radialGradient id="glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.65"/>
          <stop offset="48%" stop-color="#d97706" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#02030a" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="disk" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.15"/>
          <stop offset="50%" stop-color="#fef3c7" stop-opacity="0.95"/>
          <stop offset="100%" stop-color="#f59e0b" stop-opacity="0.15"/>
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="#02030a"/>
      <circle cx="320" cy="180" r="165" fill="url(#glow)"/>
      <circle cx="320" cy="180" r="78" fill="none" stroke="#fde68a" stroke-width="5" opacity="0.7"/>
      <ellipse cx="320" cy="180" rx="225" ry="34" fill="none" stroke="url(#disk)" stroke-width="14"/>
      <ellipse cx="320" cy="180" rx="185" ry="22" fill="none" stroke="#fbbf24" stroke-width="4" opacity="0.8"/>
      <circle cx="320" cy="180" r="54" fill="#02030a" stroke="#f5b963" stroke-width="2"/>
      <rect x="24" y="24" width="164" height="62" rx="10" fill="#0a0f1c" fill-opacity="0.85" stroke="#334155"/>
      <rect x="38" y="40" width="84" height="8" rx="4" fill="#f5b963"/>
      <rect x="38" y="58" width="128" height="10" rx="5" fill="#f8fafc"/>
      <rect x="466" y="24" width="150" height="34" rx="17" fill="#0a0f1c" fill-opacity="0.85" stroke="#334155"/>
      <circle cx="488" cy="41" r="5" fill="#38bdf8"/>
      <rect x="502" y="37" width="94" height="8" rx="4" fill="#cbd5e1"/>
      <g fill="#ffffff" opacity="0.75">
        <circle cx="95" cy="120" r="1.5"/><circle cx="530" cy="110" r="2"/>
        <circle cx="140" cy="290" r="1.5"/><circle cx="510" cy="275" r="1.5"/>
        <circle cx="210" cy="70" r="1.2"/><circle cx="435" cy="295" r="1.8"/>
      </g>
    </svg>
  `),
  chronos: svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
      <rect width="640" height="360" fill="#040914"/>
      <rect x="26" y="26" width="588" height="308" rx="14" fill="#091122" stroke="#1e293b"/>
      <rect x="48" y="48" width="130" height="12" rx="6" fill="#38bdf8"/>
      <rect x="48" y="68" width="210" height="8" rx="4" fill="#64748b"/>
      <rect x="492" y="48" width="98" height="28" rx="14" fill="#0ea5e9" fill-opacity="0.18" stroke="#38bdf8"/>
      <path d="M48 220 L108 205 L168 232 L228 150 L288 188 L348 124 L408 168 L468 112 L528 142 L590 98" fill="none" stroke="#38bdf8" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M48 220 L108 205 L168 232 L228 150 L288 188 L348 124 L408 168 L468 112 L528 142 L590 98 L590 250 L48 250 Z" fill="#38bdf8" opacity="0.12"/>
      <rect x="48" y="272" width="542" height="16" rx="8" fill="#1e293b"/>
      <rect x="140" y="272" width="260" height="16" rx="8" fill="#f5b963" opacity="0.85"/>
      <circle cx="400" cy="280" r="11" fill="#ffffff" stroke="#f59e0b" stroke-width="3"/>
    </svg>
  `),
  cryovault: svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
      <rect width="640" height="360" fill="#050814"/>
      <circle cx="320" cy="180" r="126" fill="none" stroke="#1e293b" stroke-width="2" stroke-dasharray="6 6"/>
      <circle cx="320" cy="180" r="92" fill="#0b1329" stroke="#38bdf8" stroke-width="2"/>
      <path d="M320 124 L362 142 L362 182 C362 212 343 234 320 244 C297 234 278 212 278 182 L278 142 Z" fill="#38bdf8" fill-opacity="0.16" stroke="#7dd3fc" stroke-width="2.5"/>
      <rect x="307" y="176" width="26" height="22" rx="4" fill="#f5b963"/>
      <path d="M312 176 V168 A8 8 0 0 1 328 168 V176" fill="none" stroke="#fef3c7" stroke-width="2.5"/>
      <rect x="42" y="64" width="154" height="58" rx="10" fill="#0b1224" stroke="#334155"/>
      <rect x="58" y="80" width="76" height="8" rx="4" fill="#7dd3fc"/>
      <rect x="58" y="98" width="118" height="8" rx="4" fill="#475569"/>
      <rect x="444" y="64" width="154" height="58" rx="10" fill="#0b1224" stroke="#334155"/>
      <rect x="460" y="80" width="88" height="8" rx="4" fill="#f5b963"/>
      <rect x="460" y="98" width="112" height="8" rx="4" fill="#475569"/>
      <rect x="42" y="238" width="154" height="58" rx="10" fill="#0b1224" stroke="#334155"/>
      <rect x="58" y="254" width="92" height="8" rx="4" fill="#34d399"/>
      <rect x="58" y="272" width="118" height="8" rx="4" fill="#475569"/>
      <rect x="444" y="238" width="154" height="58" rx="10" fill="#0b1224" stroke="#334155"/>
      <rect x="460" y="254" width="82" height="8" rx="4" fill="#818cf8"/>
      <rect x="460" y="272" width="116" height="8" rx="4" fill="#475569"/>
      <line x1="196" y1="93" x2="256" y2="132" stroke="#38bdf8" stroke-width="1.5" opacity="0.6"/>
      <line x1="444" y1="93" x2="384" y2="132" stroke="#f5b963" stroke-width="1.5" opacity="0.6"/>
      <line x1="196" y1="267" x2="256" y2="228" stroke="#34d399" stroke-width="1.5" opacity="0.6"/>
      <line x1="444" y1="267" x2="384" y2="228" stroke="#818cf8" stroke-width="1.5" opacity="0.6"/>
    </svg>
  `),
  terraforge: svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
      <defs>
        <linearGradient id="terrain" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.7"/>
          <stop offset="100%" stop-color="#0f172a" stop-opacity="0.2"/>
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="#060913"/>
      <rect x="24" y="24" width="380" height="312" rx="12" fill="#0b1120" stroke="#1e293b"/>
      <path d="M44 250 L110 175 L165 205 L230 118 L295 168 L345 135 L384 250 Z" fill="url(#terrain)" stroke="#fbbf24" stroke-width="2.5"/>
      <path d="M44 275 L125 220 L195 242 L265 180 L335 215 L384 275 Z" fill="#38bdf8" fill-opacity="0.15" stroke="#38bdf8" stroke-width="1.8"/>
      <rect x="420" y="24" width="196" height="92" rx="10" fill="#0b1120" stroke="#f5b963"/>
      <rect x="436" y="42" width="90" height="8" rx="4" fill="#f5b963"/>
      <rect x="436" y="64" width="160" height="10" rx="5" fill="#1e293b"/>
      <rect x="436" y="64" width="112" height="10" rx="5" fill="#f5b963"/>
      <rect x="420" y="134" width="196" height="92" rx="10" fill="#0b1120" stroke="#38bdf8"/>
      <rect x="436" y="152" width="104" height="8" rx="4" fill="#38bdf8"/>
      <rect x="436" y="174" width="160" height="10" rx="5" fill="#1e293b"/>
      <rect x="436" y="174" width="136" height="10" rx="5" fill="#38bdf8"/>
      <rect x="420" y="244" width="196" height="92" rx="10" fill="#0b1120" stroke="#334155"/>
      <rect x="436" y="262" width="84" height="8" rx="4" fill="#cbd5e1"/>
      <rect x="436" y="284" width="160" height="10" rx="5" fill="#1e293b"/>
      <rect x="436" y="284" width="96" height="10" rx="5" fill="#818cf8"/>
    </svg>
  `),
  helios: svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
      <rect width="640" height="360" fill="#050814"/>
      <rect x="56" y="34" width="528" height="52" rx="26" fill="#0d152a" stroke="#38bdf8" stroke-width="1.5"/>
      <circle cx="88" cy="60" r="10" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
      <line x1="95" y1="67" x2="103" y2="75" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="118" y="54" width="240" height="12" rx="6" fill="#e2e8f0"/>
      <rect x="486" y="45" width="84" height="30" rx="15" fill="#f5b963"/>
      <rect x="56" y="106" width="320" height="218" rx="12" fill="#0b1224" stroke="#1e293b"/>
      <rect x="78" y="128" width="140" height="10" rx="5" fill="#f5b963"/>
      <rect x="78" y="152" width="272" height="9" rx="4.5" fill="#cbd5e1" opacity="0.85"/>
      <rect x="78" y="172" width="248" height="9" rx="4.5" fill="#cbd5e1" opacity="0.85"/>
      <rect x="78" y="192" width="260" height="9" rx="4.5" fill="#cbd5e1" opacity="0.85"/>
      <rect x="78" y="224" width="76" height="22" rx="6" fill="#38bdf8" fill-opacity="0.16" stroke="#38bdf8"/>
      <rect x="164" y="224" width="76" height="22" rx="6" fill="#38bdf8" fill-opacity="0.16" stroke="#38bdf8"/>
      <rect x="250" y="224" width="76" height="22" rx="6" fill="#38bdf8" fill-opacity="0.16" stroke="#38bdf8"/>
      <rect x="394" y="106" width="190" height="218" rx="12" fill="#0b1224" stroke="#1e293b"/>
      <circle cx="445" cy="175" r="6" fill="#38bdf8"/>
      <circle cx="530" cy="155" r="7" fill="#f5b963"/>
      <circle cx="490" cy="235" r="8" fill="#818cf8"/>
      <circle cx="545" cy="265" r="5" fill="#34d399"/>
      <line x1="445" y1="175" x2="530" y2="155" stroke="#475569" stroke-width="1.5"/>
      <line x1="445" y1="175" x2="490" y2="235" stroke="#475569" stroke-width="1.5"/>
      <line x1="530" y1="155" x2="490" y2="235" stroke="#475569" stroke-width="1.5"/>
      <line x1="490" y1="235" x2="545" y2="265" stroke="#475569" stroke-width="1.5"/>
    </svg>
  `),
};

export const CELESTIAL_BODIES: CelestialBodyData[] = [
  {
    id: 'station',
    n: 'Cooper Station',
    lx: -58,
    r: 6.8,
    oa: 24,
    oe: 0.04,
    P: 0.35,
    inc: 0.08,
    tilt: 0.12,
    spin: 0.38,
    station: true,
    project: {
      title: 'Orbital Habitat OS',
      tagline: 'Distributed Micro-Frontend & Telemetry Control Hub',
      role: 'Systems Architect',
      year: '2026',
      status: 'LIVE',
      previewImage: MOCKUPS.habitat,
      summary:
        'Modular command dashboard orchestrating live sensor feeds, automated life-support diagnostics, and zero-downtime module federation across edge nodes.',
      techStack: ['React', 'TypeScript', 'Module Federation', 'GraphQL', 'Docker'],
      highlights: [
        'Sub-second state synchronization across 12 autonomous micro-apps',
        'Role-based mission operator permissions & audit logging',
        'Automated failover recovery with zero UI frame drops',
      ],
      metrics: [
        { label: 'Active Modules', value: '12' },
        { label: 'System Uptime', value: '99.99%' },
      ],
      liveUrl: 'https://your-demo-link.com/habitat',
      repoUrl: 'https://github.com/yourusername/orbital-habitat-os',
    },
  },
  {
    id: 'gargantua',
    n: 'Gargantua',
    lx: 0,
    r: 19.0,
    oa: 0,
    oe: 0,
    P: 1,
    inc: 0,
    tilt: 0.06,
    spin: 0.14,
    disk: true,
    project: {
      title: 'Astroverse 3D Engine',
      tagline: 'Relativistic WebGL Space & Interactive Portfolio Platform',
      role: 'Lead Creative Developer',
      year: '2026',
      status: 'LIVE',
      previewImage: MOCKUPS.astroverse,
      summary:
        'Interactive Three.js & custom GLSL shader universe featuring gravitational lensing, Rayleigh atmospheric limb scattering, and procedural spatial Web Audio.',
      techStack: ['React', 'Three.js', 'GLSL', 'TypeScript', 'Zustand', 'Web Audio'],
      highlights: [
        'Custom ray-bent accretion disk & Einstein ring fragment shaders',
        'Zero-asset procedural PBR planet textures & synthesized SFX',
        'Adaptive VRAM & pixel-ratio pipeline for smooth 60 FPS rendering',
      ],
      metrics: [
        { label: 'Frame Rate', value: '60 FPS' },
        { label: 'Gzip Bundle', value: '185 KB' },
      ],
      liveUrl: 'https://your-demo-link.com/astroverse',
      repoUrl: 'https://github.com/yourusername/astroverse',
    },
  },
  {
    id: 'miller',
    n: "Miller's Planet",
    lx: 54,
    r: 5.2,
    oa: 52,
    oe: 0.02,
    P: 0.72,
    inc: 0.03,
    tilt: 0.05,
    spin: 0.28,
    atmoCol: [0.32, 0.68, 1.0],
    project: {
      title: 'Chronos Stream Analytics',
      tagline: 'High-Frequency Time-Series Ingestion & Replay Engine',
      role: 'Full-Stack Engineer',
      year: '2026',
      status: 'DEPLOYED',
      previewImage: MOCKUPS.chronos,
      summary:
        'Low-latency distributed stream processor built to ingest, visualize, and scrub high-frequency event streams with sub-40ms end-to-end precision.',
      techStack: ['Node.js', 'TypeScript', 'WebSockets', 'Redis', 'ClickHouse'],
      highlights: [
        'Processes 25,000+ concurrent telemetry events per second',
        'Interactive time-dilation scrubbing & anomaly detection alerts',
        'Binary WebSocket protocol cutting payload bandwidth by 68%',
      ],
      metrics: [
        { label: 'Latency', value: '< 38 ms' },
        { label: 'Throughput', value: '25k msg/s' },
      ],
      liveUrl: 'https://your-demo-link.com/chronos',
      repoUrl: 'https://github.com/yourusername/chronos-stream',
    },
  },
  {
    id: 'mann',
    n: "Mann's Planet",
    lx: 106,
    r: 5.5,
    oa: 88,
    oe: 0.14,
    P: 1.45,
    inc: 0.11,
    tilt: 0.22,
    spin: 0.21,
    atmoCol: [0.65, 0.84, 1.0],
    project: {
      title: 'CryoVault Zero-Knowledge Storage',
      tagline: 'End-to-End Encrypted Cloud Vault & Key Recovery Protocol',
      role: 'Security & Cryptography Developer',
      year: '2025',
      status: 'DEPLOYED',
      previewImage: MOCKUPS.cryovault,
      summary:
        'Client-side encrypted file vault utilizing WebCrypto AES-GCM, Shamir secret sharing, and verifiable audit trails so servers never see plaintext data.',
      techStack: ['Rust', 'WebAssembly', 'WebCrypto', 'React', 'PostgreSQL'],
      highlights: [
        'WASM-accelerated client-side encryption at 420 MB/s',
        'Threshold key recovery split across hardware & social guardians',
        'Zero-knowledge file sharing with expiring cryptographic tokens',
      ],
      metrics: [
        { label: 'Encryption', value: 'AES-256-GCM' },
        { label: 'Throughput', value: '420 MB/s' },
      ],
      liveUrl: 'https://your-demo-link.com/cryovault',
      repoUrl: 'https://github.com/yourusername/cryovault',
    },
  },
  {
    id: 'edmunds',
    n: "Edmunds' Planet",
    lx: 158,
    r: 5.0,
    oa: 126,
    oe: 0.08,
    P: 2.35,
    inc: 0.06,
    tilt: 0.18,
    spin: 0.25,
    atmoCol: [0.95, 0.68, 0.42],
    project: {
      title: 'Algorithms Visualiser',
      tagline: 'An online python IDE with a simple visualisations for the written algorithm',
      role: 'Web Developper',
      year: '2026',
      status: 'LIVE',
      previewImage: '../../../../public/img/screenshots/algo-viz.jpeg',
      summary:
        'Browser-native procedural terrain generator combining hydraulic erosion simulation, multifractal noise graphs, and real-time PBR texture baking.',
      techStack: ['WebGL2', 'GLSL', 'TypeScript', 'React Flow', 'Web Workers'],
      highlights: [
        'GPU compute-style ping-pong framebuffers for real-time erosion',
        'Exports seamless 4K albedo, normal, roughness & height maps',
        'Non-destructive node graph with instant parameter hot-reloading',
      ],
      metrics: [
        { label: 'Erosion Rate', value: '120 steps/s' },
        { label: 'Export Res', value: '4096 px' },
      ],
      liveUrl: 'https://visualize-algos.vercel.app/',
      repoUrl: 'https://github.com/DylaneAxel-Chaibi/algorithms-visualizer/',
    },
  },
  {
    id: 'pantagruel',
    n: 'Pantagruel',
    lx: 214,
    r: 6.4,
    oa: 172,
    oe: 0.05,
    P: 3.6,
    inc: 0.09,
    tilt: 0.04,
    spin: 0.18,
    star: true,
    atmoCol: [0.55, 0.78, 1.0],
    project: {
      title: 'Helios Neural Search',
      tagline: 'Semantic Vector Retrieval & Multi-Modal RAG Engine',
      role: 'AI Systems Engineer',
      year: '2026',
      status: 'IN DEVELOPMENT',
      previewImage: MOCKUPS.helios,
      summary:
        'Hybrid dense-sparse search engine indexing technical documentation, codebases, and research papers with citation-grounded synthesis.',
      techStack: ['Python', 'PyTorch', 'pgvector', 'FastAPI', 'Next.js'],
      highlights: [
        'Reciprocal rank fusion combining BM25 and dense embeddings',
        'Inline source-span highlighting with hallucination guardrails',
        'Sub-120ms semantic query latency across 1M+ indexed chunks',
      ],
      metrics: [
        { label: 'Recall@10', value: '94.6%' },
        { label: 'Query Time', value: '115 ms' },
      ],
      liveUrl: 'https://your-demo-link.com/helios',
      repoUrl: 'https://github.com/yourusername/helios-search',
    },
  },
];