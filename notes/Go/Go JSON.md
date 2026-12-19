---
type: concept
status: draft
sources: ["[[src 2026-11-29 go docs]]"]
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [encoding/json, json/v2, struct tags, omitempty, omitzero, DisallowUnknownFields]
tags: [go, golang, json, serialization]
---

# Go JSON

> [!abstract] In one breath
> `encoding/json` turns structs into JSON (`Marshal`) and back (`Unmarshal`), steered by **struct tags** like `` `json:"salaryMin,omitzero"` ``. Only exported fields are encoded.
> Go 1.27 adds **`encoding/json/v2`**, with stricter defaults, and now runs v1 on top of it. v1 isn't going away.

## The story

The job board's web app expects `{"id":…,"companyId":…,"salaryMin":…}` in camelCase, but Go fields are `ID`, `CompanyID`, `SalaryMin`.
A partner posts `{"titel": "SRE"}` with a typo, and v1 silently drops it, so you store a job with no title. And a job with no tags goes out as `"tags": null`, which crashes the frontend's `.map()`.

## The picture

```mermaid
flowchart LR
  GO["Go value<br/>job.Job{ID, Title, Salary, Tags}"] -->|"json.Marshal / Encoder.Encode<br/>tags pick names, omitzero drops zeros"| JS["JSON text<br/>{id, title, salaryMin, tags}"]
  JS -->|"json.Unmarshal / Decoder.Decode<br/>DisallowUnknownFields rejects typos"| GO
```
*The struct tag is the contract between the Go field and the JSON key, in both directions.*[^1]

## How it works

### 1. Marshal and struct tags
**Pattern**
```go
type T struct {
	Field  int    `json:"field"`           // key name
	Opt    string `json:"opt,omitempty"`   // drop if "", 0-length slice/map, nil…
	Num    int    `json:"num,omitzero"`    // drop if the zero value (0 here)
	Secret string `json:"-"`               // never encoded
	hidden string                          // unexported: never encoded, no tag needed
}
b, err := json.Marshal(v)                  // []byte, error
```

**In jobfeed** (`internal/job/job.go`, trimmed)
```go
type Salary struct {
	SalaryMin int    `json:"salaryMin,omitzero"` // no salary given → no key, instead of 0
	SalaryMax int    `json:"salaryMax,omitzero"`
	Currency  string `json:"currency,omitempty"`
}

type Job struct {
	ID       string    `json:"id"`
	Title    string    `json:"title"`
	Salary             // embedded with no tag: its fields appear at the top level
	Tags     []string  `json:"tags"`
	PostedAt time.Time `json:"postedAt"`  // encoded as an RFC 3339 string
}
```
Real response from `GET /jobs/j1`:
```json
{"id":"j1","companyId":"c1","title":"Go Developer","location":"Berlin","remote":false,"seniority":"mid","salaryMin":60000,"salaryMax":80000,"currency":"EUR","tags":["go","backend"],"postedAt":"2026-11-29T15:09:16.63251914Z","status":"open"}
```
Embedded struct fields "are usually marshaled as if their inner exported fields were fields in the outer struct", which is why `salaryMin` sits beside `title`.[^1]

| Option | Drops the field when… | Use for |
|---|---|---|
| `omitempty` | `false`, `0`, nil pointer/interface, empty string/slice/map | strings and collections |
| `omitzero` | the zero value, or `IsZero()` returns true | numbers, bools, `time.Time`, structs |

For bools, numbers, pointers and interfaces, the v2 docs say to "migrate to specifying `omitzero`", because v2 redefines `omitempty` in JSON terms.[^2]

### 2. Decode request bodies with a `Decoder`
**In jobfeed** (`internal/httpapi/server.go`, `createJob`)
```go
r.Body = http.MaxBytesReader(w, r.Body, 1<<20) // cap the body at 1 MiB
dec := json.NewDecoder(r.Body)                  // streams from the body, no ReadAll
dec.DisallowUnknownFields()                     // "titel" → error instead of silently ignored

var j job.Job
if err := dec.Decode(&j); err != nil {           // pass a pointer so Decode can fill it
	writeJSON(w, http.StatusBadRequest, errorBody{Error: "invalid JSON: " + err.Error()})
	return
}
```
Real response: `400 {"error":"invalid JSON: json: unknown field \"titel\""}`.

| Decision | Why | The alternative, and why it lost |
|---|---|---|
| `Decoder` on `r.Body` | reads the stream directly and supports `DisallowUnknownFields` | `io.ReadAll` + `Unmarshal`: an extra copy, and unknown keys are ignored |
| `DisallowUnknownFields` | typos become 400s you can see | the default ignores unknown keys, and bad data gets in quietly |
| `MaxBytesReader` | a 2 GB body can't exhaust memory | no limit: one bad client can take the server down |

### 3. Encode responses with an `Encoder`
```go
func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json") // headers first…
	w.WriteHeader(status)                              // …then the status…
	if err := json.NewEncoder(w).Encode(v); err != nil { // …then the body
		slog.Error("encode response", "err", err)      // too late to change the status
	}
}
```

### 4. `encoding/json/v2` (Go 1.27)
v2 has the same `Marshal`/`Unmarshal` shape plus options, and stricter defaults.[^3] Behaviour observed with go1.27.4:

| Case | v1 `encoding/json` | v2 `encoding/json/v2` |
|---|---|---|
| nil `Tags` slice | `"tags":null` | `"tags":[]` |
| key `"TITLE"` for field `title` | matched (case-insensitive) | ignored (exact match) |
| duplicate key `{"id":"a","id":"b"}` | accepted, last wins (`b`) | error: `duplicate object member name "id"` |
| unknown key | ignored, or rejected via `Decoder.DisallowUnknownFields` | ignored, or rejected via `json.RejectUnknownMembers(true)` |
| invalid UTF-8 | replaced with U+FFFD | error |

```go
import jsonv2 "encoding/json/v2"   // alias it: both packages are named json

b, _ := jsonv2.Marshal(job)                                      // nil slices become []
err := jsonv2.Unmarshal(data, &j, jsonv2.RejectUnknownMembers(true)) // options are variadic
```
"The v1 API will continue to be supported and users are not required to migrate."[^3] For this API, the `null` tags are the biggest practical difference. The v1 fix is to initialise `Tags: []string{}` before encoding.

## Gotchas

> [!warning] Lowercase fields vanish
> `internal string` is never in the output, and no tag can change that. Only exported (uppercase) fields are encoded.

> [!warning] Numbers in `map[string]any` are `float64`
> Unmarshal `{"n":42}` into `map[string]any` and `n` is a `float64` (real output). Decode into a struct with typed fields whenever you know the shape.[^4]

> [!warning] A wrong type is an error, not a coercion
> `{"salaryMin":"60000"}` into an `int` field: *"cannot unmarshal string into Go struct field Job.salaryMin of type int"* (real output). Go won't convert it for you, unlike `z.coerce` in [[_Zod|Zod]].

## Check yourself

> [!question]- Why does `salaryMin` appear at the top level of the job JSON?
> `Salary` is embedded with no JSON tag, so its exported fields are encoded as if they were `Job`'s own.

> [!question]- `omitempty` or `omitzero` for `SalaryMin int`?
> `omitzero`. It's the one the v2 docs recommend for numbers and bools, and it works the same in v1 and v2.

> [!question]- What does `DisallowUnknownFields` protect against?
> Typos and unexpected keys (`"titel"`) being silently dropped. With it, decoding fails and you return a 400.

> [!ai] Verified (2026-11-29, go1.27.4 linux/amd64)
> Every row of the v1/v2 table was produced by a program using both packages. `encoding/json/v2` imported with no `GOEXPERIMENT` set. The `GET /jobs/j1` body came from `curl` against the running server, and the 400 body from the `httptest` suite. The `float64` and type-mismatch messages are real output.
> The advice to initialise `Tags` to `[]string{}` for the frontend is mine, not from the docs.

## Related

[[Go Types and Structs]] · [[Go HTTP Server]] · [[Go Errors]] · [[_Zod|Zod]] (the same "validate at the edge" job in TypeScript) · [[_Web Platform|Web Platform]]

[^1]: [[src 2026-11-29 go docs]]: encoding/json Marshal package doc (struct tags, omitempty, omitzero, embedded fields)
[^2]: [[src 2026-11-29 go docs]]: encoding/json package doc (Migrating to v2)
[^3]: [[src 2026-11-29 go docs]]: doc/go1.27 (New encoding/json/v2 and encoding/json/jsontext packages)
[^4]: [[src 2026-11-29 go docs]]: encoding/json Unmarshal package doc (interface values, case-insensitive match)

> [!lesson-nav] Go · 10 of 12
> [[Go Sync and Context|← Previous]] · [[_Go|Topic map]] · [[Go HTTP Server|Next → HTTP Server]]
