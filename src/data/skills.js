// Single source of truth for the skills constellation, the filter chips,
// and the accessible skill cards. Everything in the Capabilities section
// renders from this file.

export const LEVEL_LABELS = {
  5: 'Daily driver',
  4: 'Advanced',
  3: 'Proficient',
  2: 'Exploring',
};

export const CATEGORIES = [
  {
    id: 'languages',
    name: 'Languages',
    color: '#93a9ef',
    blurb: 'The core toolset — from manual memory management to the browser.',
    centroid: [0.26, 0.32],
  },
  {
    id: 'systems',
    name: 'Systems & Security',
    color: '#7cd0ba',
    blurb: 'Home-lab honed: Linux internals, networks, and defensive posture.',
    centroid: [0.75, 0.28],
  },
  {
    id: 'data',
    name: 'Data & Bio',
    color: '#b79ce8',
    blurb: 'Computational biology tooling — reading messy data carefully.',
    centroid: [0.26, 0.74],
  },
  {
    id: 'web',
    name: 'Web & Product',
    color: '#d9ac7f',
    blurb: 'End-to-end product engineering, from schema to interface.',
    centroid: [0.75, 0.76],
  },
];

// `minor` skills appear in the skill cards but are left off the canvas,
// keeping the visualization to a curated set of core technologies.
export const SKILLS = [
  // Languages
  { id: 'python',     name: 'Python',       cat: 'languages', level: 5, proof: 'Data analysis, tooling, and every quick idea since day one.' },
  { id: 'cpp',        name: 'C++',          cat: 'languages', level: 4, proof: 'OOP & polymorphism — built a multi-account savings planner for CS009C.' },
  { id: 'js',         name: 'JavaScript',   cat: 'languages', level: 4, proof: 'This site: hand-rolled canvas engines, zero runtime dependencies.' },
  { id: 'ts',         name: 'TypeScript',   cat: 'languages', level: 3, proof: 'Typed refactors of personal projects.', minor: true },
  { id: 'sql',        name: 'SQL',          cat: 'languages', level: 3, proof: 'Relational schema design for CogniTrack.' },
  { id: 'htmlcss',    name: 'HTML / CSS',   cat: 'languages', level: 4, proof: 'Semantic markup, custom properties, container-aware layout.', minor: true },

  // Systems & Security
  { id: 'linux',      name: 'Linux',        cat: 'systems', level: 4, proof: 'Daily environment — servers, VMs, and the home lab run on it.' },
  { id: 'networking', name: 'Networking',   cat: 'systems', level: 4, proof: 'Subnetting, routing, and packet-level debugging in an isolated lab.' },
  { id: 'shell',      name: 'Bash / Shell', cat: 'systems', level: 4, proof: 'Automation, pipelines, and glue for everything below the GUI.', minor: true },
  { id: 'wireshark',  name: 'Wireshark',    cat: 'systems', level: 3, proof: 'Packet inspection and protocol analysis in the sandbox.', minor: true },
  { id: 'virt',       name: 'Virtualization', cat: 'systems', level: 3, proof: 'Isolated VM topologies for safe security experiments.', minor: true },
  { id: 'git',        name: 'Git',          cat: 'systems', level: 4, proof: 'Branch discipline, clean history, and code review workflows.' },

  // Data & Bio
  { id: 'pandas',     name: 'pandas',       cat: 'data', level: 4, proof: 'Per-subject regressions on the sleepstudy dataset.' },
  { id: 'numpy',      name: 'NumPy',        cat: 'data', level: 3, proof: 'Vectorized numerics under the analysis stack.', minor: true },
  { id: 'matplotlib', name: 'Matplotlib',   cat: 'data', level: 3, proof: 'Mean-shift visualizations and publication-style figures.', minor: true },
  { id: 'jupyter',    name: 'Jupyter',      cat: 'data', level: 4, proof: 'Where the exploratory work happens — notebooks as lab journals.' },
  { id: 'rnaseq',     name: 'RNA-seq',      cat: 'data', level: 2, proof: 'NGS pipelines — the reason for the bioinformatics specialization.' },
  { id: 'dataviz',    name: 'Data Viz',     cat: 'data', level: 3, proof: 'Choosing the honest chart over the impressive one.', minor: true },

  // Web & Product
  { id: 'react',      name: 'React',        cat: 'web', level: 3, proof: 'Component architecture for the CogniTrack dashboard.' },
  { id: 'node',       name: 'Node.js',      cat: 'web', level: 3, proof: 'REST APIs with Express behind CogniTrack.' },
  { id: 'express',    name: 'Express',      cat: 'web', level: 3, proof: 'Routing, middleware, and auth scaffolding.', minor: true },
  { id: 'vite',       name: 'Vite',         cat: 'web', level: 3, proof: 'This site’s build pipeline.', minor: true },
  { id: 'rest',       name: 'REST APIs',    cat: 'web', level: 3, proof: 'Designing resource models that survive contact with the client.', minor: true },
];

// Explicit edges — drawn as constellation lines. Intentional relationships,
// not a generated mesh: each link is a pairing I actually use together.
export const LINKS = [
  ['python', 'pandas'],
  ['python', 'numpy'],
  ['python', 'jupyter'],
  ['python', 'shell'],
  ['python', 'sql'],
  ['pandas', 'matplotlib'],
  ['pandas', 'rnaseq'],
  ['numpy', 'matplotlib'],
  ['matplotlib', 'dataviz'],
  ['jupyter', 'rnaseq'],
  ['jupyter', 'dataviz'],
  ['cpp', 'linux'],
  ['linux', 'shell'],
  ['linux', 'networking'],
  ['linux', 'virt'],
  ['linux', 'git'],
  ['networking', 'wireshark'],
  ['virt', 'networking'],
  ['js', 'ts'],
  ['js', 'htmlcss'],
  ['js', 'react'],
  ['js', 'node'],
  ['ts', 'react'],
  ['react', 'vite'],
  ['react', 'htmlcss'],
  ['node', 'express'],
  ['node', 'sql'],
  ['express', 'rest'],
  ['git', 'vite'],
];
