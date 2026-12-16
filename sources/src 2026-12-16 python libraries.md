---
type: source
status: draft
sources: []
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-01-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python]
---

# python libraries

## Origin

Official project documentation and package release metadata fetched 2026-12-16 in `raw/2026-12-16-python-stack/`. Dates are artifact uploads. Documentation maintained by each listed project and contributors.

| Docs | Maintainer | Release | PyPI date |
|---|---|---|---|
| [pytest](https://github.com/pytest-dev/pytest/tree/9.2.0/doc/en) | pytest-dev | [9.2.0](https://pypi.org/project/pytest/9.2.0/) | 2026-10-27 |
| [mypy](https://github.com/python/mypy/tree/v2.4.1/docs/source) | python | [2.4.1](https://pypi.org/project/mypy/2.4.1/) | 2026-10-28 |
| [ruff](https://github.com/astral-sh/ruff/tree/0.17.7/docs) | astral-sh | [0.17.7](https://pypi.org/project/ruff/0.17.7/) | 2026-12-10 |
| [httpx](https://github.com/encode/httpx/tree/0.29.0/docs) | encode | [0.29.0](https://pypi.org/project/httpx/0.29.0/) | 2026-11-26 |
| [requests](https://github.com/psf/requests/tree/v2.34.2/docs) | psf | [2.34.2](https://pypi.org/project/requests/2.34.2/) | 2026-05-14 |
| [typer](https://github.com/fastapi/typer/tree/0.29.3/docs) | fastapi | [0.29.3](https://pypi.org/project/typer/0.29.3/) | 2026-11-26 |
| [rich](https://github.com/Textualize/rich/tree/v15.0.0/docs) | Textualize | [15.0.0](https://pypi.org/project/rich/15.0.0/) | 2026-04-12 |
| [beautifulsoup4](https://www.crummy.com/software/BeautifulSoup/bs4/doc/) | Leonard Richardson | [4.15.0](https://pypi.org/project/beautifulsoup4/4.15.0/) | 2026-06-07 |
| [numpy](https://github.com/numpy/numpy/tree/v2.5.5/doc/source) | numpy | [2.5.5](https://pypi.org/project/numpy/2.5.5/) | 2026-11-15 |
| [pandas](https://pandas.pydata.org/docs/user_guide/merging.html) | pandas-dev | [3.1.2](https://pypi.org/project/pandas/3.1.2/) | 2026-11-30 |
| [redis](https://github.com/redis/redis-py/tree/v8.2.1/docs) | redis | [8.2.1](https://pypi.org/project/redis/8.2.1/) | 2026-12-14 |

## Summary

The developer tools check different properties of one package. The client libraries fetch and parse data. Arrays, tables and Redis provide different ways to process and reuse the result.

## Evidence and notes

- Requests quickstart, timeouts — “If no timeout is specified explicitly, requests do not time out.”
- HTTPX advanced clients — “a `Client` instance uses [HTTP connection pooling](https://en.wikipedia.org/wiki/HTTP_persistent_connection)”.
- Rich tables — “a variety of ways to render tabular data to the terminal.”
- NumPy broadcasting, general rules — “they are equal, or” / “one of them is 1.”
- See [[_Python]] for the runnable lessons and [[_pandas]] and [[_Web Scraping]] for the larger workflows. Redis client examples belong to the API path.
- Redis [SET command](https://redis.io/docs/latest/commands/set/) includes EX seconds. Redis 8.12.0 tested with redis-py 8.2.1 on 2026-12-16. The worker in [[FastAPI Outbox Worker]] sets a marker without expiry. The cache exercise uses a TTL.

## Reproduce the checks

- [pytest scopes](https://docs.pytest.org/en/stable/how-to/fixtures.html#fixture-scopes) — “Possible values for ``scope`` are” function, class, module, package or session. [[Python pytest Isolation]] changes only that lifetime.
- [Ruff linter](https://docs.astral.sh/ruff/linter/) and [formatter](https://docs.astral.sh/ruff/formatter/) · [[Python Ruff and Type Checks]] compares both commands with the mypy check.
- [HTTPX transports](https://www.python-httpx.org/advanced/transports/) · [Requests quickstart](https://requests.readthedocs.io/en/latest/user/quickstart/) · [NumPy broadcasting](https://numpy.org/doc/stable/user/basics.broadcasting.html) · [pandas merge guide](https://pandas.pydata.org/docs/user_guide/merging.html). The lessons use local fixtures.
