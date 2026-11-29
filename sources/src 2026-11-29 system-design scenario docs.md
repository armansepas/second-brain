---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2026-12-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [System design scenario docs, Email provider limits docs]
tags: [system-design, email, rate-limiting, idempotency]
---

# System design scenario docs

## Origin

- **What:** email-provider docs fetched 2026-11-29 for [[System Design Scenario - Daily Job Alert Emails]]: the provider's rate limits, batch size and idempotency rules are the hard numbers that scenario is designed around. Everything else in the scenario cites [[src 2026-11-29 system-design docs]].
- **Raw copy:** `raw/2026-11-29 system-design-scenario-docs/` (safe to delete; the quotes below hold the key claims)
- **Freshness:** provider limits and plans change often, so `review_after` is one month.

| Short name (used in footnotes) | What | Publisher | Date / version |
|---|---|---|---|
| **Resend usage limits** | "Usage Limits" (rate limits, email quotas). https://resend.com/docs/api-reference/rate-limit | Resend | as served 2026-11-29 |
| **Resend batch** | "Send Batch Emails" (`POST /emails/batch`). https://resend.com/docs/api-reference/emails/send-batch-emails | Resend | as served 2026-11-29 |
| **Resend idempotency** | "Idempotency Keys". https://resend.com/docs/dashboard/emails/idempotency-keys | Resend | as served 2026-11-29 |
| **Resend errors** | "Errors" (status codes and names). https://resend.com/docs/api-reference/errors | Resend | as served 2026-11-29 |
| **Resend unsubscribe** | "Add an unsubscribe link to transactional emails". https://resend.com/docs/dashboard/emails/add-unsubscribe-to-transactional-emails | Resend | as served 2026-11-29 |
| **SES quotas** | "Managing your Amazon SES sending limits" and "Errors related to the sending quotas". https://docs.aws.amazon.com/ses/latest/dg/manage-sending-quotas.html | Amazon SES Developer Guide | as served 2026-11-29 |

## Summary

Email providers cap how fast you may call them: Resend by API requests per second per team, Amazon SES by messages per second and per rolling 24 hours.
Resend's batch endpoint sends up to 100 emails per request, and its `Idempotency-Key` header makes a retried send safe for 24 hours, with distinct 409 errors for "same key, different body" and "same key, still in progress".
Bulk senders must offer one-click unsubscribe (RFC 8058).

## Key quotes

### Rate limits and quotas
- "The default maximum rate limit is **10 requests per second per team**. This limit applies across all API keys associated with your team. This number can be increased for trusted senders upon request." (Resend usage limits)
- "After that, you'll hit the rate limit and receive a `429` response error code." … "This can be done by introducing a queue mechanism or reducing the number of concurrent requests per second." (Resend usage limits)
- Response headers include `retry-after`: "How many seconds to wait before making a follow-up request." (Resend usage limits)
- "Paid sending plans have no daily quota, only the monthly limit." (Resend usage limits)
- "Sending rate —The maximum number of emails that Amazon SES can accept from your account each second. You can exceed this quota for short bursts, but not for sustained periods of time." (SES quotas)
- "Sending quota —The maximum number of emails that you can send in a 24-hour period. This quota is calculated on a rolling time period." (SES quotas)
- "When your account is in the Amazon SES sandbox, you can only send 200 messages per 24-hour period, and your maximum sending rate is one message per second." (SES quotas)
- "we don't recommend that you send an email to multiple recipients in a single call to the SendEmail API operation, because if the call fails, the entire email is rejected. We recommend that you call SendEmail once for every recipient." (SES quotas)
- On hitting a quota or rate, "Amazon SES drops the message and doesn't attempt to redeliver it." … "you should program your application to wait for an interval of up to 10 minutes, and then retry the send request." (SES quota errors)

### Batching
- "Resend provides a batching endpoint that permits you to send up to 100 emails in a single API call." (Resend batch)
- Batch `Idempotency-Key`: "Must be **unique per API request**", "Idempotency keys expire after **24 hours**", "maximum length of **256 characters**". (Resend batch)
- "The `attachments` field isn't supported yet." (Resend batch)

### Idempotency
- "When you send an email with an idempotency key, Resend checks whether an email with the same idempotency key has already been sent in the last 24 hours." (Resend idempotency)
- "you can make the same request and our API will give the same response, without actually sending the email again." (Resend idempotency)
- "One idea is to format idempotency keys like `<event-type>/<entity-id>`, for example `welcome-user/123456789`." (Resend idempotency)
- "`409`: `invalid_idempotent_request` - this idempotency key has already been used on a request that had a different payload. Retrying this request is useless without changing the idempotency key or payload." (Resend idempotency)
- "`409`: `concurrent_idempotent_requests` - another request with the same idempotency key is in progress. … it is safe to retry this request later if needed." (Resend idempotency)

### Errors
- `validation_error`, status 400: "An error was found with one or more fields in the request." (Resend errors)
- `rate_limit_exceeded`, status 429: "Too many requests. Please limit the number of requests per second." (Resend errors)
- `application_error`, status 500: "Try the request again later." · `service_unavailable`, status 503: "Try the request again later." (Resend errors)

### Unsubscribe
- "your bulk messages must include a URL version in your list-unsubscribe header, `List-Unsubscribe-Post: List-Unsubscribe=One-Click`, and to allow for a `POST` request from the same URL. This follows RFC 8058" (Resend unsubscribe)
- "Ensure that users stop receiving email within 48 hours of this request." (Resend unsubscribe)
- "Gmail and Yahoo require RFC 8058 compliance for bulk senders (those sending more than 5,000 messages per day to their domains)." (Resend unsubscribe)

## Notes created

[[System Design Scenario - Daily Job Alert Emails]]
