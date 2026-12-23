# Profile

Draft from Dhruv's resume. The agent answers only from this file.
Lines marked TODO are unknown: fill them in or delete them before the agent uses this.

## Introduction
Dhruv is a software engineer working on generative AI and backend systems, with a Bachelor of Engineering in Computer Science.

## Experience
### Software Engineer (Gen AI / Backend), Prismberry Technologies, April 2026 to present
TODO: confirm what you are allowed to share publicly about this work.

- Built AgentIQ, an enterprise AI agent platform for asking questions of databases in natural language.
  - A 9-stage text-to-SQL pipeline with hybrid retrieval (BM25, vector and foreign-key graph), two-stage LLM planning and SQL validation with sqlglot.
  - A voice agent using Sarvam speech-to-text and OpenAI Realtime.
  - Model tiers (Auto, Fast and Deep) with automatic routing and a credit cap per run.
  - Prompt caching and intent-based routing.
  - Temporal workflows for signup and workspace setup.
  - A metrics engine that explains how each number was calculated.
  - Integrations: APIs for multiple MCP servers, web search, and charts in chat.
- Built multi-provider LLM orchestration with LiteLLM and a LangGraph state machine, with SSE streaming and Celery ingestion.
- Moved embeddings from a hosted OpenAI API to a self-hosted Hugging Face Text Embeddings Inference service on AWS EKS.
- Deployed open-source embedding and reranking models in place of paid APIs.
- Built support for multiple MCP servers per agent, with ownership checks.

TODO: what did you personally build in the voice agent?

## Projects
### SHL Recommender
Recommends assessments from a 377-item catalogue for a given job description.
Built with FastAPI, Gemini and Pinecone. Live demo: shl-recommender-green.vercel.app. Code: github.com/dhruv4326/shl-recommender

### AI Support Agent (RAG system)
Question answering over PDFs, with event-driven ingestion, Qdrant semantic search, grounded responses and REST APIs.
Built with FastAPI, Qdrant, OpenAI, Inngest, Railway and Streamlit.

### Abstractly, a research paper chatbot
Real-time questions over generative AI research papers, with a web interface, document ingestion and conversation context.
Built with Google Gemini and Pinecone.

## Skills
- Languages: Python, C++, SQL
- GenAI and LLMs: LangChain, LangGraph, LlamaIndex, RAG, MCP, multi-agent systems, LiteLLM
- Vector databases: Milvus, Qdrant, Pinecone
- Backend and APIs: FastAPI, PostgreSQL, REST APIs
- Tools: Git, GitHub, Docker, Postman
- Computer science: data structures, algorithms, object-oriented programming

## Education
Bachelor of Engineering in Computer Science, Chandigarh University, June 2021 to July 2025.

## Availability and preferences
- Roles wanted: TODO
- Location, remote and relocation: TODO
- Notice period or joining date: TODO
- Spoken languages: TODO

## Contact
- Email: dhruvs2645@gmail.com
- LinkedIn: TODO (real profile URL)
- GitHub: TODO (real profile URL)

## Rules for the agent
- Answer only from this profile. If something is not here, say you don't know and suggest emailing Dhruv.
- Do not invent experience, numbers or skills.
- Do not discuss salary, or internal details of employer work beyond what is written here.
