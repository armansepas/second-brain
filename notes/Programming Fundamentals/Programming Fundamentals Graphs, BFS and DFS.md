---
type: concept
status: draft
sources: ["[[src 2026-11-30 programming-fundamentals docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2028-11-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [graph, BFS, breadth-first search, DFS, depth-first search, topological sort, adjacency list, DAG, cycle detection]
tags: [programming-fundamentals, algorithms, graphs]
---

# Programming Fundamentals Graphs, BFS and DFS

> [!abstract] In one breath
> A **graph** is things (**vertices**) and connections (**edges**). Store it as an **adjacency list**: a map from each vertex to its neighbours. **BFS** explores level by level and finds shortest paths when every edge counts the same. **DFS** goes as deep as it can, then backtracks, and its finishing order gives a **topological sort** (a valid order for dependent steps) and detects cycles.
> Both run in O(V + E): linear in the size of the graph.

## The story

Two job-board problems turn out to be the same problem.
- **"How close is this candidate?"** They know JavaScript, and the job wants React Native. Skills relate to each other (JavaScript → TypeScript → React → React Native), and the board wants the number of hops.
- **"In what order do the nightly steps run?"** `dedupe` needs `scrape`, `index` needs `dedupe`, and `alert-emails` needs `index`. Someone adds a dependency by mistake, and the pipeline must refuse to start instead of looping forever.

## The picture

```mermaid
flowchart LR
  JS["javascript<br/>level 0"] --- TS["typescript<br/>level 1"]
  JS --- NODE["node<br/>level 1"]
  TS --- R["react<br/>level 2"]
  NODE --- EX["express<br/>level 2"]
  R --- RN["react-native<br/>level 3"]
  PY["python"] --- DJ["django"]
  PY --- PD["pandas"]
```
*BFS from `javascript` reaches every skill in level order, so `react-native` is found at distance 3. The Python skills are a separate **component**: no path exists.*[^1]

```mermaid
flowchart LR
  S["scrape"] --> D["dedupe"] --> I["index"] --> A["alert-emails"]
  D --> ST["salary-stats"]
  A -. "the mistake: a cycle" .-> S
```
*A directed acyclic graph (DAG) of nightly steps. The dotted edge would create a cycle, and then no valid order exists.*[^2]

## How it works

### 1. Vocabulary and representation
A graph G = (V, E) is a set of vertices and a set of pairs of vertices. Edges are **directed** (ordered pairs, "must run before") or **undirected** ("is related to").[^1]
The usual representation is a map from each vertex to its list of neighbours, which takes Θ(|V| + |E|) space.[^1]

**In the skills graph** (`src/graph.ts`):
```ts
export type Graph = Map<string, string[]> // vertex → neighbours

export function undirected(edges: [string, string][]): Graph {
  const g: Graph = new Map()
  for (const [u, v] of edges) {
    g.set(u, [...(g.get(u) ?? []), v])     // store each undirected edge…
    g.set(v, [...(g.get(v) ?? []), u])     // …in both directions
  }
  return g
}
```

> [!ai] Added context, not from a source
> The other common representation is an **adjacency matrix** (a V×V grid of booleans). It checks "is there an edge u→v?" in O(1) but always costs V² memory. Most real graphs, like skills, follows and links, are sparse, so lists win.

### 2. BFS: shortest paths by hops
"Explore graph nodes in increasing order of distance."[^1] Use a **queue**: take the oldest vertex, and add every neighbour not seen yet. The first time you reach a vertex is along a shortest path, so record its **parent** and follow parents back from the target.[^1]

**Pattern**
```ts
const parent = new Map([[s, null]])          // doubles as the "visited" set
const queue = [s]
for (let head = 0; head < queue.length; head++) {
  for (const v of g.get(queue[head]!) ?? []) {
    if (parent.has(v)) continue              // never enqueue twice → O(V + E)
    parent.set(v, queue[head]!)
    queue.push(v)
  }
}
```

**In candidate matching** (`src/demo-graph.ts`):
```ts
shortestPath(skills, "javascript", "react-native") // ['javascript','typescript','react','react-native']
shortestPath(skills, "react", "pandas")            // null: different components
```
The queue uses a head index rather than `shift()`, for the reason in [[Programming Fundamentals Arrays, Lists, Stacks and Queues]].

### 3. DFS: go deep, then backtrack
"Visit outgoing adjacencies recursively, but never revisit a vertex."[^2] DFS answers reachability ("can I get there at all?") but **not** shortest paths.[^2]
Its power is the **finishing order**: the order in which each vertex's recursive visit completes.

### 4. Topological sort and cycle detection
"If G is a DAG, the reverse of a finishing order is a topological order": every edge u → v has u before v.[^2]
If the graph has a cycle, DFS will at some point follow an edge to a vertex that is still on the current path (an ancestor).[^2] Mark vertices as *visiting* while they're on the path.

**In the nightly pipeline** (`src/graph.ts`):
```ts
const visit = (u: string): void => {
  state.set(u, "visiting")                                  // u is on the current DFS path
  for (const v of g.get(u) ?? []) {
    if (state.get(v) === "visiting") throw new Error(`cycle: ${v} → … → ${u} → ${v}`)
    if (!state.has(v)) visit(v)
  }
  state.set(u, "done")
  finished.push(u)                                          // record when u FINISHES
}
for (const u of g.keys()) if (!state.has(u)) visit(u)       // cover every component
return finished.reverse()
// → [ 'scrape', 'dedupe', 'salary-stats', 'index', 'alert-emails' ]
// after adding alert-emails → scrape: "cycle: scrape → … → alert-emails → scrape"
```
`salary-stats` can run any time after `dedupe`. A topological order is *a* valid order, not *the* only one.

## Comparison

| | BFS | DFS |
|---|---|---|
| Frontier structure | queue (FIFO) | stack (the call stack, when recursive) |
| Finds | shortest paths by number of edges | reachability, finishing order |
| Classic uses | "degrees of separation", fewest hops, web crawl by depth | topological sort, cycle detection, connected components |
| Time | O(V + E)[^1] | O(V + E) for a full traversal[^2] |

When edges have **weights** (minutes of travel, salary gaps), BFS isn't enough. You need Dijkstra's algorithm, which uses a priority queue ([[Programming Fundamentals Trees, Heaps and Tries]]).

## Gotchas

> [!warning] Forgetting "visited" turns a graph walk into an infinite loop
> Unlike a tree, a graph can lead back to where you started. Record visited vertices *when you enqueue or enter them*, not when you leave.

> [!warning] Recursive DFS can overflow the stack
> A path of 20,000 vertices means 20,000 nested calls, past Node's ~12,500-frame default measured in [[Programming Fundamentals Memory, Stack and Heap]]. For deep graphs, use an explicit stack array.

## Check yourself

> [!question]- Why does BFS find shortest paths but DFS doesn't?
> BFS reaches every vertex at distance i before any at distance i+1, so the first visit is along a shortest path. DFS follows one path as deep as it goes and may reach a vertex the long way first.

> [!question]- How does DFS detect a cycle in a directed graph?
> It meets an edge to a vertex still marked "visiting", one that is on the current path. That edge closes a loop.

> [!question]- What does O(V + E) mean for a graph with 1,000 skills and 3,000 relations?
> About 4,000 steps: each vertex is handled once and each edge is looked at once (twice if undirected).

> [!ai] Verified (2026-11-30, Node 26.13.1, TypeScript 7.0.2)
> `src/graph.ts` and `src/demo-graph.ts` pass `tsc --strict`, and the outputs in the comments are real. `node:test` checks that BFS picks the 2-hop route a→c→d over the 3-hop one, and that the topological order puts u before v for every edge. The adjacency-matrix comparison is my addition.

## Related

[[Programming Fundamentals Recursion and Dynamic Programming]] · [[Programming Fundamentals Trees, Heaps and Tries]] · [[Programming Fundamentals Big-O and Complexity]] · [[System Design Queues and Events]]

[^1]: [[src 2026-11-30 programming-fundamentals docs]]: MIT 6.006 L9 (graph definitions, adjacency lists, BFS, shortest paths tree)
[^2]: [[src 2026-11-30 programming-fundamentals docs]]: MIT 6.006 L10 (DFS, Full-DFS, topological sort, cycle detection)

> [!lesson-nav] Programming Fundamentals · 7 of 14
> [[Programming Fundamentals Trees, Heaps and Tries|← Previous]] · [[_Programming Fundamentals|Topic map]] · [[Programming Fundamentals Searching and Sorting|Next → Searching and Sorting]]
