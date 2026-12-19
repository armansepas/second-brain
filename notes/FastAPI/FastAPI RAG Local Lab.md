---
type: howto
status: draft
sources: ["[[src 2026-12-16 langchain and langgraph]]", "[[src 2026-12-16 pgvector and rag services]]", "[[src 2026-12-16 fastapi and pydantic]]", "[[src 2026-12-16 sqlalchemy and alembic]]", "[[src 2026-12-16 python libraries]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, fastapi]
---

# FastAPI RAG Local Lab

> [!abstract] Run a multi-agent support assistant with an async API, tenant-scoped vector search, a second HTTP service and source citations.[^1]

## Start locally

A runbook is a short operating guide. Here Alice uploads a refund policy, then asks about it while a second agent checks the service. Bob can see the public monitor but cannot read Alice’s text. Begin with [[Python Setup with uv]] and [[FastAPI First Route]].[^1]

```mermaid
flowchart LR
 U["POST /documents"] --> P["Split and embed"] --> DB[("PostgreSQL + pgvector")]
 A["POST /ask"] --> R["Redis quota"] --> G["LangGraph"]
 G --> D["LangChain runbook agent"] --> DB
 G --> S["LangChain status agent"] --> H["HTTPX to monitor"]
 D --> J["Check evidence and compose"]
 S --> J --> O["Answer and citations"]
```
*Ingestion prepares the index. Each question gets a fresh graph run and scoped tools.*[^1]

The bundle is `runbook-assistant-2026-12-16.zip`. Enter the extracted `runbook-assistant` directory in a Linux terminal and run `uv sync --locked`. To build from the notes alone, follow [[#Build from the notes]] first.

> [!warning] Disposable local services only
> The two predictable tokens and password are public teaching fixtures. Use synthetic documents. Keep all ports on loopback. These containers discard their data when stopped. The default chat model is scripted and the vectors use word overlap. No paid model or secret is needed.

```sh
docker run --rm -d --name runbook-pg -p 127.0.0.1:55433:5432 -e POSTGRES_PASSWORD=local_lab -e POSTGRES_DB=rag pgvector/pgvector:pg17
docker run --rm -d --name runbook-redis -p 127.0.0.1:56380:6379 redis:8.12.0
export RAG_DB=postgresql+psycopg://postgres:local_lab@127.0.0.1:55433/rag
export RAG_REDIS=redis://127.0.0.1:56380/0
export RAG_TOKENS='{"alice":"blue","bob":"green"}'
unset RAG_CHAT_MODEL RAG_EMBEDDING_MODEL
export LANGSMITH_TRACING=false
docker exec runbook-pg pg_isready -U postgres -d rag
```

Wait for accepting connections. Run the following in the same shell. The tests talk to the databases directly and simulate the monitor. The last command stays running.

```sh
uv run alembic upgrade head
uv run alembic check
uv run pytest -q
uv run uvicorn app.main:create_app --factory --port 8010
```

In a second terminal from the same directory run `uv run uvicorn status_service:app --port 8011`. In a third, run `uv run python demo.py`. Or open http://127.0.0.1:8010/docs, authorize with alice and try the payloads in demo.py.

## Read the result

| Request | Expected result |
|---|---|
| Alice uploads the policy | 201 and one chunk, then 409 on a repeat |
| Alice asks with status | answered, a fourteen-day excerpt and a timestamped healthy observation |
| Bob asks the same question | partial, only public status |
| Bob asks without status | insufficient, no citations |

An ID such as `chunk:13` identifies a stored row. IDs vary across runs. Try the outage exercise in [[FastAPI RAG Service Calls]]. Stop both servers with Ctrl+C when done. Remove only these disposable services with `docker stop runbook-pg runbook-redis`.

## Build from the notes

Create a new folder, save the pyproject.toml below and run `uv sync`. The bundled lockfile pins transitive dependencies. A fresh resolution can differ. Create the app directory and an empty app/__init__.py. Copy the complete files from these lessons.

| File | Source |
|---|---|
| app/contracts.py | [[FastAPI RAG Request Contracts]] |
| app/storage.py | [[LangChain pgvector Retrieval]] |
| app/agents.py | [[LangChain Agents and Tool Messages]] |
| app/synthesis.py | [[LangChain Evidence and Structured Output]] |
| app/workflow.py | [[LangGraph State and Nodes]] |
| app/main.py | [[FastAPI RAG Quotas and Deadlines]] |
| status_service.py | [[FastAPI RAG Service Calls]] |
| test_rag.py | [[FastAPI RAG Evaluation]] |
| demo.py | Below |

Run `uv run alembic init migrations` once. In migrations/env.py replace `target_metadata = None` with these lines.

```python
import os
from app.storage import Base
config.set_main_option("sqlalchemy.url", os.environ["RAG_DB"].replace("%", "%%"))
target_metadata = Base.metadata
```

Save the included revision as `migrations/versions/17a3be8fcfc5_chunks.py`. The extension must be available on the server. Read [[FastAPI RAG Ingestion and Migrations]] and return to the local service commands above.

## Switch providers #level/mid

[[LangChain Model Providers]] explains independent chat and embedding settings. Changing embedding spaces requires uploading the policy again. Hosted calls send data to the configured provider and may cost money.

## Release checklist #level/senior

Replace fixture authentication, separate writer permissions, set document retention, monitor query cost and validate evidence quality. Treat HTTP success, source coverage and factual correctness as distinct checks. The lab has no durable conversation history.


## Complete implementation

> [!example]- `pyproject.toml` · complete file
> ```toml
> [project]
> name = "rag"
> version = "0.1.0"
> requires-python = ">=3.15.3"
> dependencies = [
>     "alembic>=1.20.1",
>     "fastapi>=0.168.1",
>     "httpx>=0.29.0",
>     "langchain>=1.7.0",
>     "langchain-core>=1.9.5",
>     "langchain-openai>=1.8.10",
>     "langchain-text-splitters>=1.2.0",
>     "langgraph>=1.3.3",
>     "pgvector>=0.5.1",
>     "psycopg[binary]>=3.3.10",
>     "pydantic>=2.14.4",
>     "pydantic-settings>=2.16.4",
>     "redis>=8.2.1",
>     "sqlalchemy[asyncio]>=2.1.10",
>     "uvicorn==0.57.0",
> ]
>
> [dependency-groups]
> dev = [
>     "mypy>=2.4.1",
>     "pytest>=9.2.0",
>     "pytest-asyncio>=1.5.0",
>     "ruff>=0.17.7",
> ]
>
> [tool.pytest.ini_options]
> asyncio_mode = "auto"
> asyncio_default_fixture_loop_scope = "function"
> ```

> [!example]- `migrations/versions/17a3be8fcfc5_chunks.py` · complete file
> ```python
> """chunks
>
> Revision ID: 17a3be8fcfc5
> Revises:
> Create Date: 2026-12-16 14:23:13.122638
>
> """
> from typing import Sequence, Union
>
> from alembic import op
> import sqlalchemy as sa
> import pgvector.sqlalchemy
>
>
> # revision identifiers, used by Alembic.
> revision: str = '17a3be8fcfc5'
> down_revision: Union[str, Sequence[str], None] = None
> branch_labels: Union[str, Sequence[str], None] = None
> depends_on: Union[str, Sequence[str], None] = None
>
>
> def upgrade() -> None:
>     op.execute("CREATE EXTENSION IF NOT EXISTS vector")
>     """Upgrade schema."""
>     # ### commands auto generated by Alembic - please adjust! ###
>     op.create_table('rag_chunk',
>     sa.Column('id', sa.Integer(), nullable=False),
>     sa.Column('tenant', sa.String(), nullable=False),
>     sa.Column('space', sa.String(), nullable=False),
>     sa.Column('digest', sa.String(), nullable=False),
>     sa.Column('position', sa.Integer(), nullable=False),
>     sa.Column('title', sa.String(), nullable=False),
>     sa.Column('body', sa.String(), nullable=False),
>     sa.Column('vector', pgvector.sqlalchemy.vector.VECTOR(dim=256), nullable=False),
>     sa.PrimaryKeyConstraint('id'),
>     sa.UniqueConstraint('tenant', 'space', 'digest', 'position', name='uq_chunk')
>     )
>     # ### end Alembic commands ###
>
>
> def downgrade() -> None:
>     """Downgrade schema."""
>     # ### commands auto generated by Alembic - please adjust! ###
>     op.drop_table('rag_chunk')
>     # ### end Alembic commands ###
> ```

> [!example]- `demo.py` · complete file
> ```python
> import httpx
>
>
> def main() -> None:
>     with httpx.Client(base_url="http://127.0.0.1:8010", timeout=35) as client:
>         auth = {"Authorization": "Bearer alice"}
>         doc = {
>             "title": "Support policy",
>             "text": "Refund requests expire after fourteen days.",
>         }
>         uploaded = client.post("/documents", headers=auth, json=doc)
>         if uploaded.status_code != 409:
>             uploaded.raise_for_status()
>         for name in ("alice", "bob"):
>             response = client.post(
>                 "/ask",
>                 headers={"Authorization": f"Bearer {name}"},
>                 json={
>                     "question": "What is the refund deadline?",
>                     "include_status": True,
>                 },
>             )
>             response.raise_for_status()
>             print(name, response.json())
>
>
> if __name__ == "__main__":
>     main()
> ```

> [!ai] Tested example · 2026-12-16
> The Runbook Assistant uses Python 3.15.3, LangChain 1.7.0 and LangGraph 1.3.3. Local tests used scripted chat and lexical vectors. Hosted model behavior and the suggested design exercises remain unverified.

## Check yourself

> [!question]- Which process serves the public health observation?
> The monitor on port 8011. The assistant runs on 8010.

> [!question]- What proves isolation in the exercise?
> Bob receives public status but no policy quote from Alice.

## Related

[[_LangChain]] · [[_LangGraph]] · [[_SQLAlchemy]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 langchain and langgraph]] · [[src 2026-12-16 pgvector and rag services]] · [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] — official guides, pinned project configuration and tested lab.

> [!lesson-nav] FastAPI · 2 of 25
> [[FastAPI First Route|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI RAG Request Contracts|Next → RAG Request Contracts]]
