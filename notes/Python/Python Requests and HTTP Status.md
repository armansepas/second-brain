---
type: howto
status: draft
sources: ["[[src 2026-12-16 python and uv]]", "[[src 2026-12-16 python libraries]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior, mid, senior]
aliases: []
tags: [enriched, python]
---

# Python Requests and HTTP Status

> [!abstract] A feed answers with JSON even on a missing page. Separate transport success, HTTP success and valid business data.[^1]

## The pattern

A Session shares defaults across requests. Prepare a request to inspect encoding. In real I/O specify connect and read timeouts, call raise_for_status and then parse the expected payload.[^1]

## Run it

First run `uv add requests` in the project. Save `requests_and_http_status.py` beside `pyproject.toml`. Predict the output, then run `uv run python requests_and_http_status.py`.

```python
import requests
from unittest.mock import patch
with requests.Session() as client:
    req = requests.Request("GET", "https://example.org/jobs", params={"q":"C++"})
    print(client.prepare_request(req).url)
    answer = requests.Response()
    answer.status_code = 404  # no network request in this test
    with patch.object(client, "send", return_value=answer):
        response = client.get("https://example.org/jobs", timeout=(2, 5))
        try:
            response.raise_for_status()
        except requests.HTTPError:
            print(response.status_code)
```

The encoded query ends in C%2B%2B. The request completed yet the status check raised. The timeout pair bounds connection and read inactivity separately.[^1]

## Change one thing #level/mid

Set status_code to 204. The status check succeeds. Skip JSON decoding for an empty response. Test a malformed success body separately.

## Where it breaks #level/senior

Requests is synchronous. A blocking call inside an async route holds up other work on that event loop. Choose an async client for that path. A read timeout alone cannot bound total elapsed time.[^1]

> [!ai] Verified · 2026-12-16
> Ran the example on CPython 3.15.3 with requests 2.34.2. The Job Board exercise is original.

## Check yourself

> [!question]- Why pass params?
> It encodes literal plus signs so they survive query decoding.

> [!question]- Does a 404 mean a timeout?
> No. An HTTP response arrived with a failure status.

## Related

[[Python HTTPX Clients and Transports]] · [[Python Testing with pytest]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] · [[src 2026-12-16 python libraries]] — Requests quickstart, sessions and unittest.mock.

> [!lesson-nav] Python · 46 of 54
> [[Python uv Workspaces|← Previous]] · [[_Python|Topic map]] · [[Python HTTPX Clients and Transports|Next → HTTPX Clients and Transports]]
