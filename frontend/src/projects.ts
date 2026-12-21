// The ids match PROJECT_IDS in backend/app/tools.py (the agent's show_project tool).
// Do not rename them. 'shl-recommender' is new and unknown to the backend until PROJECT_IDS is updated.
export type Project = {
  id: string
  name: string
  summary: string
  tech: string[]
  links: { label: string; href: string }[]
}

export const PROJECTS: Project[] = [
  {
    id: 'agentiq',
    name: 'AgentIQ',
    summary: 'Enterprise AI agent platform for asking questions of business data in plain language.',
    tech: [],
    links: [],
  },
  {
    id: 'support-agent',
    name: 'AI Support Agent',
    summary: 'PDF question answering with event-driven ingestion and grounded answers.',
    tech: ['FastAPI', 'Qdrant', 'OpenAI', 'Inngest', 'Streamlit'],
    links: [],
  },
  {
    id: 'abstractly',
    name: 'Abstractly',
    summary: 'A chatbot for a generative AI research paper, with conversation history.',
    tech: ['Flask', 'LangChain', 'Gemini', 'Pinecone'],
    links: [{ label: 'Code', href: 'https://github.com/dhruv4326/Abstractly' }],
  },
  {
    id: 'shl-recommender',
    name: 'SHL Recommender',
    summary: 'Recommends assessments from a 377-item catalogue for a job description.',
    tech: ['FastAPI', 'Gemini', 'Pinecone'],
    links: [
      { label: 'Live demo', href: 'https://shl-recommender-green.vercel.app' },
      { label: 'Code', href: 'https://github.com/dhruv4326/shl-recommender' },
    ],
  },
]
