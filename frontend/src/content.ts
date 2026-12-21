// All text on the site lives here. Only facts supplied by Dhruv; no invented numbers, quotes or logos.

export const SITE = {
  name: 'Dhruv Saini',
  short: 'Dhruv',
  role: 'GenAI and backend engineer',
  url: 'https://dhruvsaini.in',
}

export const CONTACT = {
  email: 'dhruvs2645@gmail.com',
  linkedin: 'https://www.linkedin.com/in/dhruv-saini-941228314/',
  github: 'https://github.com/dhruv4326',
}

export const NAV = [
  { label: 'Work', href: '#agentiq' },
  { label: 'Projects', href: '#projects' },
  { label: 'Skills', href: '#skills' },
  { label: 'Contact', href: '#contact' },
]

export const HERO = {
  muted: "Don't just prompt,",
  strong: 'build.',
  sub: `${SITE.name}, ${SITE.role}.`,
  primary: { label: 'See my work', href: '#agentiq' },
  secondary: { label: 'Email me', href: `mailto:${CONTACT.email}` },
  // The ribbon in the hero: a messy spoken question turns into a clean answer.
  messy: "uh so what does Dhruv actually build, like, agents? and um, the backend stuff behind them…  ",
  clean: 'Dhruv builds AI agents, retrieval systems and the backends behind them.  ',
}

export const ABOUT = {
  tag: 'About',
  title: 'Software Engineer Intern (GenAI / Backend)',
  company: 'Prismberry Technologies',
  when: 'April 2026 to present',
  text: 'I build AI agents, retrieval systems and the backends behind them.',
}

export const AGENTIQ = {
  tag: 'Main project',
  name: 'AgentIQ',
  lead: 'An enterprise AI agent platform for asking questions of business data in plain language.',
  privacy: 'Shown without screenshots, client names, ticket numbers or internal details.',
  myWork: 'My work',
  pipeline: {
    title: 'Text-to-SQL pipeline',
    text: 'Hybrid BM25, vector and foreign-key graph retrieval, two-stage LLM planning, and sqlglot validation.',
    mine: 'Moved its schema retrieval from OpenAI embeddings to an open-source model.',
    steps: ['Question', 'Retrieve', 'Plan', 'Generate SQL', 'Validate', 'Answer'],
  },
  voice: {
    title: 'Voice agent',
    text: 'Talk to the same agent that powers chat, with real-time speech-to-text and spoken replies.',
    mine: 'Organization API keys, model settings and usage quotas for voice.',
  },
  tiers: {
    title: 'Model tiers',
    text: 'Automatic routing and a credit cap per run.',
    items: ['Auto', 'Fast', 'Deep'],
  },
  more: [
    { title: 'Prompt caching', text: 'Prompt caching and intent-based routing.' },
    { title: 'RAG', text: 'Self-hosted open-source embeddings and reranking.' },
    { title: 'Temporal workflows', text: 'For signup and workspace setup.' },
    { title: 'Metrics engine', text: 'Explains how each number was calculated.' },
    { title: 'Integrations', text: 'APIs for multiple MCP servers, web search, and charts in chat.' },
  ],
}

export const PROJECTS_SECTION = { tag: 'Projects', title: 'Things I built on my own' }

export const SKILLS_SECTION = {
  tag: 'Skills',
  title: 'Tools I build with',
  text: 'From Python and FastAPI backends to vector databases and LLM frameworks.',
  pills: ['Backend', 'Retrieval', 'Agents'],
  cta: { label: 'See the projects', href: '#projects' },
  phone: { title: 'AgentIQ', caption: 'Text-to-SQL pipeline' },
  groups: [
    { name: 'Languages', items: ['Python', 'C++', 'SQL'] },
    { name: 'AI', items: ['LangChain', 'LangGraph', 'LlamaIndex', 'RAG', 'MCP', 'LiteLLM'] },
    { name: 'Vector databases', items: ['Milvus', 'Qdrant', 'Pinecone'] },
    { name: 'Backend and tools', items: ['FastAPI', 'PostgreSQL', 'Temporal', 'Docker', 'Git'] },
  ],
}

export const EDUCATION = {
  tag: 'Education',
  degree: 'B.E. Computer Science',
  school: 'Chandigarh University',
  when: '2021 to 2025',
}

export const CONTACT_SECTION = {
  tag: 'Contact',
  title: 'Say hello',
  text: 'The fastest way to reach me is email.',
  links: [
    { label: 'Email', value: CONTACT.email, href: `mailto:${CONTACT.email}` },
    { label: 'LinkedIn', value: 'dhruv-saini', href: CONTACT.linkedin },
    { label: 'GitHub', value: 'dhruv4326', href: CONTACT.github },
  ],
}

export const RESUME = { label: 'Resume (PDF)', href: '/resume.pdf' }

export const NO_LINK = 'No public link yet'
