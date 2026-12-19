---
type: howto
status: draft
sources: ["[[src 2026-12-16 fastapi and pydantic]]", "[[src 2026-12-16 sqlalchemy and alembic]]", "[[src 2026-12-16 python libraries]]", "[[src 2026-12-16 python and uv]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, fastapi]
---

# FastAPI Local Lab

> [!abstract] Build the Job Board locally, then submit one application twice and recover an interrupted delivery. Start with just Python and uv. The integration tests also use Docker.[^1]

## Start with one endpoint

Use [[Python Setup with uv]] first. The examples use Linux shell commands, Python 3.15.3 and uv 0.13.16. If you have the board project from `python-board-2026-12-16.zip`, enter its root, run `uv sync --locked` and skip project creation. For a manual build use an empty directory.[^1]

```sh
uv init --bare --python 3.15.3 --vcs none board
cd board
uv add fastapi==0.168.1 uvicorn==0.57.0 'sqlalchemy[asyncio]==2.1.10' 'psycopg[binary]==3.3.10'
uv add alembic==1.20.1 pydantic==2.14.4 pydantic-settings==2.16.4 redis==8.2.1
uv add --dev pytest==9.2.0 httpx2==2.18.1 mypy==2.4.1 ruff==0.17.7
mkdir app
touch app/__init__.py
```

Save [[FastAPI First Route|first.py]] and run `uv run python first.py` before setting up services. It should print ID 7, then 422. A failure here is independent of PostgreSQL.

## Assemble the files #level/mid

Copy the complete files from the linked examples in order. Keep the root beside pyproject.toml. The small excerpts in other lessons illustrate those same files.

| Destination | Lesson |
|---|---|
| app/config.py | [[Pydantic Settings and Environment]] |
| app/schemas.py | [[Pydantic Models and Constraints]] |
| contracts.py | [[Pydantic Validators and Strictness]] |
| app/models.py | [[SQLAlchemy Mapping Tables]] |
| app/dependencies.py | [[FastAPI Lifespan and Dependencies]] |
| app/service.py | [[SQLAlchemy Conflict Handling]] |
| app/routes.py | [[FastAPI Review Endpoint]] |
| app/main.py | [[FastAPI Routers and Project Layout]] |
| app/worker.py | [[FastAPI Outbox Worker]] |
| explorer.py | [[SQLAlchemy Queries and Aggregation]] |
| edge.py | [[FastAPI Middleware and CORS]] |
| test_board.py | [[FastAPI Integration Tests]] |

## Disposable services #level/mid

> [!warning] Local exercise only
> Use fresh containers on loopback with no shared data. The demo password and three fixture tokens are public examples. Both containers discard their data when stopped. Run shell exports again in each new terminal.

```sh
docker run --rm -d --name board-lab-pg -p 127.0.0.1:55432:5432 -e POSTGRES_PASSWORD=local_lab -e POSTGRES_DB=board postgres:17-alpine
docker run --rm -d --name board-lab-redis -p 127.0.0.1:56379:6379 redis:8.12.0
export BOARD_DATABASE_URL=postgresql+psycopg://postgres:local_lab@127.0.0.1:55432/board
export BOARD_REDIS_URL=redis://127.0.0.1:56379/0
export BOARD_PRINCIPALS='{"editor":[1,10,"editor"],"candidate":[1,20,"candidate"],"other":[2,30,"editor"]}'
docker exec board-lab-pg pg_isready -U postgres -d board
```

Wait until PostgreSQL accepts connections. For a **manual build only**, run `uv run alembic init migrations`. Replace `target_metadata = None` in migrations/env.py with the following, then run `uv run alembic revision --autogenerate -m initial` and inspect the tables, keys and index. The bundle already includes that revision.[^1]

```python
import os
from app.models import Base
config.set_main_option("sqlalchemy.url", os.environ["BOARD_DATABASE_URL"].replace("%", "%%"))
target_metadata = Base.metadata
```

## First run #level/mid

```sh
uv run alembic upgrade head
uv run alembic check
uv run python contracts.py
uv run python explorer.py
uv run pytest -q
uv run uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Open http://127.0.0.1:8000/docs and use **Authorize** with editor. POST /jobs with `{"title":"Backend"}`. Copy the returned ID. Switch to candidate and POST /jobs/{job_id}/applications with that ID. Repeat for 409. Switch to other and GET /jobs for an empty list.

Stop the server with Ctrl+C. Run `uv run python -m app.worker` twice. The first invocation handles the pending event, the next returns None. After the exercise stop only the containers created above with `docker stop board-lab-pg board-lab-redis`.

## Failure boundaries #level/senior

> [!ai] Verified in a disposable Linux lab
> Used PostgreSQL 17.11 (17-alpine image) and Redis 8.12.0 on dynamically assigned loopback ports. Two pytest cases passed including a duplicate submission and recovery after a simulated Redis outage. A Uvicorn smoke test returned 200 on /live and GET /jobs. No public deployment. The worker handles a single event per invocation and fixture credentials are unsuitable for production.

## Check yourself

> [!question]- Why run tests before manual requests?
> The worker test assumes an isolated database without other pending events.

> [!question]- Why can the first job ID exceed one?
> The explorer rolls back rows but sequence allocation can advance.

## Related

[[FastAPI First Route]] · [[SQLAlchemy Alembic Migrations]] · [[_FastAPI]]

[^1]: [[src 2026-12-16 fastapi and pydantic]] · [[src 2026-12-16 sqlalchemy and alembic]] · [[src 2026-12-16 python libraries]] · [[src 2026-12-16 python and uv]] — official versions in the source notes and the tested lab.

> [!lesson-nav] FastAPI · 8 of 25
> [[FastAPI RAG Evaluation|← Previous]] · [[_FastAPI|Topic map]] · [[FastAPI Request Parameters|Next → Request Parameters]]
