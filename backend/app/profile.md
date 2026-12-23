# Profile

Draft from Dhruv's resume. The agent answers only from this file.
Lines marked TODO are unknown: fill them in or delete them before the agent uses this.

## Introduction
Dhruv is a software engineer working on generative AI and backend systems, with a Bachelor of Engineering in Computer Science.

## Experience
### Software Engineer (Gen AI / Backend), Prismberry Technologies, April 2026 to present
Built AgentIQ, an enterprise AI agent platform. People ask questions of their business data in plain language and get answers, tables and charts.

- Text-to-SQL pipeline: turns a plain question into a safe database query in 9 stages.
  - It finds the right tables with three searches together: keyword (BM25), vector, and the foreign-key graph that links tables.
  - The LLM plans in two stages before writing SQL, and sqlglot validates the SQL before it runs.
- Voice agent: people can talk to the same agent that powers chat, using Sarvam speech-to-text and OpenAI Realtime. It includes organization API keys, model settings and usage quotas for voice.
- Embeddings: moved from a hosted OpenAI API to open-source models on a self-hosted Hugging Face Text Embeddings Inference service.
  - Deployed on AWS EKS with CodeBuild, ECR and Helm. The hard part was build problems specific to the processor architecture.
  - Rewrote the embedding client so different providers share one structure. The result was lower inference cost and full control over retrieval.
- RAG over documents: each organization's documents are kept in a separate Milvus collection, with configurable chunking.
  - Added an open-source reranker that reorders results and drops passages below a minimum relevance score, so weak matches don't reach the answer.
- Model tiers (Auto, Fast and Deep): Fast suits quick questions and Deep suits work that needs retrieval and tools. Auto picks the tier for each question, and a credit cap limits what one run can spend.
- Prompt caching: the fixed part of the prompt is cached, so it isn't paid for in full on every call. Cache use is recorded so the effect can be measured.
- Intent-based routing: a question is classified first, in four levels, so simple messages skip the heavy pipeline.
- Metrics engine: every number comes with an explanation in plain words: its definition, time period and filters, plus the worked sum behind it.
  - The totals are computed in code, not by the LLM, because LLMs are unreliable at arithmetic.
- Temporal workflows: signup and workspace setup run as durable workflows, so a failed step can be retried without starting over.
- Integrations: several MCP servers per agent with ownership checks, web search through OpenAI and Tavily, and charts in chat.
  - Also solved cases where the agent picked the wrong tool when several servers offered similar ones.
- Reliability: chat now explains model provider errors instead of hanging, and the safety guardrails stopped blocking ordinary business text.
- LLM orchestration: several model providers through LiteLLM, a LangGraph state machine, answers streamed with SSE, and Celery for document ingestion.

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
- LinkedIn: linkedin.com/in/dhruv-saini-941228314
- GitHub: github.com/dhruv4326
- Resume: the "Resume (PDF)" button on this website. It also has a phone number.

## Rules for the agent
- Answer only from this profile. If something is not here, say you don't know and suggest emailing Dhruv.
- Do not invent experience, numbers or skills.
- Do not discuss salary, or internal details of employer work beyond what is written here.
