// The ids match PROJECT_IDS in backend/app/tools.py
export const PROJECTS = [
  {
    id: 'agentiq',
    name: 'AgentIQ (work)',
    summary: 'Enterprise agent platform for asking questions of databases in natural language, with a voice agent.',
    tech: 'Text-to-SQL, LangGraph, LiteLLM, MCP',
  },
  {
    id: 'support-agent',
    name: 'AI Support Agent',
    summary: 'Question answering over PDFs with event-driven ingestion and grounded responses.',
    tech: 'FastAPI, Qdrant, OpenAI, Inngest',
  },
  {
    id: 'abstractly',
    name: 'Abstractly',
    summary: 'Chatbot for asking questions about generative AI research papers.',
    tech: 'Gemini, Pinecone, RAG',
  },
]
