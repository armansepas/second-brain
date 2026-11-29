---
type: source
status: draft
sources: []
created: 2026-11-29
updated: 2026-11-29
verified:
review_after: 2027-05-29
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
aliases: [Project Architectures docs, architecture articles]
tags: [architecture, source]
---

# Project Architectures docs

## Origin

Original articles by the people who named each style, plus the current framework docs on folder layout. Everything was fetched on **2026-11-29**.

| # | What | Author, date | URL |
|---|---|---|---|
| 1 | *Hexagonal architecture, the original 2005 article* (HaT Technical Report 2005.02, v0.9) | Alistair Cockburn, 2005-09-04 | https://alistair.cockburn.us/hexagonal-architecture/ |
| 2 | *The Clean Architecture* | Robert C. Martin, 2012-08-13 | https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html |
| 3 | *Screaming Architecture* | Robert C. Martin, 2011-09-30 | https://blog.cleancoder.com/uncle-bob/2011/09/30/Screaming-Architecture.html |
| 4 | *Presentation Domain Data Layering* | Martin Fowler, 2015-08-26 | https://martinfowler.com/bliki/PresentationDomainDataLayering.html |
| 5 | *Microservices* | James Lewis & Martin Fowler, 2014-03-25 | https://martinfowler.com/articles/microservices.html |
| 6 | *Monolith First* | Martin Fowler, 2015-06-03 | https://martinfowler.com/bliki/MonolithFirst.html |
| 7 | *Microservice Premium* | Martin Fowler, 2015-05-13 | https://martinfowler.com/bliki/MicroservicePremium.html |
| 8 | *Microservice Prerequisites* | Martin Fowler, 2014-08-28 | https://martinfowler.com/bliki/MicroservicePrerequisites.html |
| 9 | *Microservice Trade-Offs* | Martin Fowler, 2015-07-01 | https://martinfowler.com/articles/microservice-trade-offs.html |
| 10 | *Conway's Law* | Martin Fowler, 2022-10-20 | https://martinfowler.com/bliki/ConwaysLaw.html |
| 11 | *Domain Driven Design* | Martin Fowler, 2020-04-22 | https://martinfowler.com/bliki/DomainDrivenDesign.html |
| 12 | *Bounded Context* | Martin Fowler, 2014-01-15 | https://martinfowler.com/bliki/BoundedContext.html |
| 13 | *Evans Classification* (entity, value object, service) | Martin Fowler, 2005-12-14 | https://martinfowler.com/bliki/EvansClassification.html |
| 14 | *Value Object* | Martin Fowler, 2016-11-14 | https://martinfowler.com/bliki/ValueObject.html |
| 15 | *DDD Aggregate* | Martin Fowler, 2013-04-23 | https://martinfowler.com/bliki/DDD_Aggregate.html |
| 16 | *Serverless Architectures* (last substantive update 2018-05-22) | Mike Roberts, on martinfowler.com | https://martinfowler.com/articles/serverless.html |
| 17 | *Vertical Slice Architecture* | Jimmy Bogard, 2018-04-19 | https://www.jimmybogard.com/vertical-slice-architecture/ |
| 18 | *Deconstructing the Monolith* (Shopify's modular monolith) | Kirsten Westeinde, 2019-02-21 | https://shopify.engineering/deconstructing-monolith-designing-software-maximizes-developer-productivity |
| 19 | **Feature-Sliced Design docs**, full text (`llms-full.txt`), methodology **v2.1** | FSD core team | https://feature-sliced.design/llms-full.txt |
| 20 | **Next.js docs**, *Project structure and organization* (`vercel/next.js`, `canary` branch, `docs/01-app/01-getting-started/02-project-structure.mdx`), `next` **16.4.6** on npm | Vercel | https://nextjs.org/docs/app/getting-started/project-structure |
| 21 | **Hono docs**, *Best Practices* (`honojs/website`, `main`, `docs/guides/best-practices.md`), `hono` **4.13.23** on npm | Hono contributors | https://hono.dev/docs/guides/best-practices |
| 22 | **Turborepo docs**, *Structuring a repository* and *Internal Packages* (page `lastUpdated: 2026-11-22`), `turbo` **2.11.13** on npm | Vercel | https://turborepo.dev/docs/crafting-your-repository/structuring-a-repository |
| 23 | **monorepo.tools** (note: written by Nx, a monorepo tool vendor) | Nx | https://monorepo.tools/ |

- **Raw copy:** `raw/2026-11-29 project-architectures-docs/` (HTML plus a markdown conversion of each; safe to delete, the quotes below hold the key claims)
- **Tool versions used to verify the examples:** TypeScript 7.0.2 (6.0.3 for dependency-cruiser), Node 24.22.3, Hono 4.13.23, @hono/node-server 2.1.11, pg 8.23.1, zod 4.6.7, PostgreSQL 19.0, dependency-cruiser 18.9.0, Next.js 16.4.6, React 19.3.1, steiger 0.10.0 with @feature-sliced/steiger-plugin 0.8.2, turbo 2.11.13, pnpm 11.25.0

## Summary

Every style here answers one question: which code may depend on which. Layers point down; hexagonal and clean architecture point **inward**, so the business rules know nothing about HTTP or the database.
Feature folders, vertical slices and Feature-Sliced Design split code **by business capability** first, and DDD gives names to those boundaries (bounded contexts, entities, value objects).
Deployment shape (monolith, modular monolith, microservices, serverless) and repo shape (monorepo, polyrepo) are separate decisions; the authors themselves say "start with a monolith" and pay the microservice premium only when the complexity demands it.

## Key quotes

### Hexagonal: Cockburn (1)
- "Create your application to work without either a UI or a database so you can run automated regression-tests against the application, work when the database becomes unavailable, and link applications together without any user involvement."
- "Allow an application to equally be driven by users, programs, automated test or batch scripts, and to be developed and tested in isolation from its eventual run-time devices and databases."
- "The rule to obey is that code pertaining to the _inside_ part should not leak into the _outside_ part."
- "A port identifies a purposeful conversation. There will typically be multiple adapters for any one port, for various technologies that may plug into that port."
- "First and worst, people tend not to take the "lines" in the layered drawing seriously. They let the application logic leak across the layer boundaries"
- "The hexagon is not a hexagon because the number six is important, but rather to allow the people doing the drawing to have room to insert ports and adapters as they need"
- "In implementation, ports and adapters show up in two flavors, which I'll call _primary_ and _secondary_ … They could be also called _driving_ adapters and _driven_ adapters."
- "A _primary actor_ is an actor that drives the application … A _secondary actor_ is one that the application drives, either to get answers from or to merely notify."
- "The ultimate benefit of a ports and adapters implementation is the ability to run the application in a fully isolated mode."
- "My selection tends to favor a small number, two, three or four ports"
- "Their shift in design was to architect the system's interfaces _by purpose_ rather than by technology, and to have the technologies be substitutable (on all sides) by adapters."

### Clean Architecture and Screaming Architecture: Martin (2, 3)
- "They all have the same objective, which is the separation of concerns. They all achieve this separation by dividing the software into layers."
- "This rule says that _source code dependencies_ can only point _inwards_. Nothing in an inner circle can know anything at all about something in an outer circle."
- "By the same token, data formats used in an outer circle should not be used by an inner circle, especially if those formats are generate by a framework in an outer circle."
- "Entities encapsulate _Enterprise wide_ business rules." · "The software in this layer contains _application specific_ business rules. It encapsulates and implements all of the use cases of the system."
- "If the database is a SQL database, then all the SQL should be restricted to this layer" (Interface Adapters)
- "This layer is where all the details go. The Web is a detail. The database is a detail." (Frameworks and Drivers)
- "No, the circles are schematic. You may find that you need more than just these four. … However, _The Dependency Rule_ always applies."
- "So we have the use case call an interface (Shown here as Use Case Output Port) in the inner circle, and have the presenter in the outer circle implement it."
- "We don't want to cheat and pass _Entities_ or Database rows."
- "When you look at the top level directory structure, and the source files in the highest level package; do they scream: **Health Care System** … Or do they scream: **Rails**" (3)
- "Frameworks are tools to be used, not architectures to be conformed to." (3)
- "The Web is a delivery mechanism, and your application architecture should treat it as such." (3)

### Layering: Fowler (4)
- "One of the most common ways to modularize an information-rich program is to separate it into three broad layers: presentation (UI), domain logic (aka business logic), and data access."
- "It's biggest advantage (for me) is that it allows me to **reduce the scope of my attention**"
- "while I often hear about data access substitution being a driver for separating the data source layer, I rarely hear of someone actually doing it."
- "The dependencies generally run from top to bottom through the layer stack: presentation depends on the domain, which then depends on the data source."
- "A common variation is to arrange things so that the domain does not depend on its data sources by introducing a mapper between the domain and data source layers. This approach is often referred to as a Hexagonal Architecture."
- "These layers are logical layers not physical tiers."
- "once any of these layers gets too big you should split your top level into domain oriented modules which are internally layered."
- "Developers don't have to be full-stack but teams should be."

### Microservices, monoliths, Conway: Fowler and colleagues (5–10)
- "In short, the microservice architectural style is an approach to developing a single application as a suite of small services, each running in its own process and communicating with lightweight mechanisms, often an HTTP resource API. These services are built around business capabilities and independently deployable by fully automated deployment machinery." (5)
- "Change cycles are tied together - a change made to a small part of the application, requires the entire monolith to be rebuilt and deployed." (5)
- "Microservices prefer letting each service manage its own database" (5)
- "when your components are services with remote communications, then refactoring is much harder than with in-process libraries." (5)
- "Almost all the successful microservice stories have started with a monolith that got too big and was broken up" (6)
- "you shouldn't start a new project with microservices, even if you're sure your application will be big enough to make it worthwhile." (6)
- "they only work well if you come up with good, stable boundaries between the services - which is essentially the task of drawing up the right set of BoundedContexts." (6)
- "While the bulk of my contacts lean toward the monolith-first approach, it is by no means unanimous." (6)
- "don't even consider microservices unless you have a system that's too complex to manage as a monolith." (7)
- "The majority of software systems should be built as a single monolithic application. Do pay attention to good modularity within that monolith" (7)
- "I've seen microservice systems vary from a team of 60 with 20 services to a team of 4 with 200 services." (7)
- Prerequisites: "**Rapid provisioning**", "**Basic Monitoring:**", "**Rapid application deployment:**" (8)
- Costs: "Distribution: Distributed systems are harder to program, since remote calls are slow and are always at risk of failure." · "Eventual Consistency" · "Operational Complexity" (9)
- "Any organization that designs a system (defined broadly) will produce a design whose structure is a copy of the organization's communication structure." (Melvin Conway, quoted in 10)
- "A dozen or two people can have deep and informal communications, so Conways Law indicates they will create a monolith." (10)

### DDD: Fowler (11–15)
- "Domain-Driven Design is an approach to software development that centers the development on programming a domain model that has a rich understanding of the processes and rules of a domain." (11)
- "The approach is particularly suited to complex domains, where a lot of often-messy logic needs to be organized." (11)
- "DDD deals with large models by dividing them into different Bounded Contexts and being explicit about their interrelationships." (12)
- "total unification of the domain model for a large system will not be feasible or cost-effective" (Eric Evans, quoted in 12)
- "Usually the dominant one is human culture, since models act as Ubiquitous Language, you need a different model when the language changes." (12)
- "**Entity:** Objects that have a distinct identity that runs through time and different representations." (13)
- "**Value Object:** Objects that matter only as the combination of their attributes. Two value objects with the same values for all their attributes are considered equal." (13)
- "One important rule to follow is that value objects should be immutable" (13)
- "JavaScript tests equality for js objects by looking at their references, ignoring the values they contain." (14)
- "A DDD aggregate is a cluster of domain objects that can be treated as a single unit." · "Any references from outside the aggregate should only go to the aggregate root." · "Transactions should not cross aggregate boundaries." (15)

### Serverless: Roberts (16)
- "Serverless architectures are application designs that incorporate third-party "Backend as a Service" (BaaS) services, and/or that include custom code run in managed, ephemeral containers on a "Functions as a Service" (FaaS) platform."
- "at a cost of increased reliance on vendor dependencies and comparatively immature supporting services."
- "You should not assume that state from one invocation of a function will be available to another invocation of the same function."
- "Serverless is not the correct approach for every problem"

### Vertical slices: Bogard (17)
- "In this style, my architecture is built around distinct requests, encapsulating and grouping all concerns from front-end to back."
- "**Minimize coupling between slices, and maximize coupling in a slice.**"
- "you start to get many abstractions around concepts that really shouldn't be abstracted (Controller MUST talk to a Service that MUST use a Repository)."
- "it does assume that your team understands code smells and refactoring."

### Modular monolith: Shopify (18)
- "A modular monolith is a system where all of the code powers a single application and there are strictly enforced boundaries between different domains."
- "We chose to evolve Shopify into a modular monolith, meaning that we would keep all of the code in one codebase, but ensure that boundaries were defined and respected between different components."
- "Each component defined a clean dedicated interface with domain boundaries expressed through a public API and took exclusive ownership of its associated data."
- "In conclusion, no architecture is often the best architecture in the early days of a system."

### Feature-Sliced Design v2.1 (19)
- "**Feature-Sliced Design** (FSD) is an architectural methodology for scaffolding front-end applications."
- "It is right for your project if: You're doing **frontend** … You're building an **application**, not a library"
- "If the current architecture works, maybe it's not worth changing."
- Layers, top to bottom: "**App** … **Processes** (deprecated) … **Pages** … **Widgets** … **Features** … **Entities** … **Shared**"
- "The trick with layers is that modules on one layer can only know about and import from modules from the layers strictly below."
- "*A module (file) in a slice can only import other slices when they are located on layers strictly below.*"
- "Slices cannot use other slices on the same layer, and that helps with high cohesion and low coupling."
- Segments: "`ui` … `api` … `model` … `lib` … `config`"
- "Typically, most frontend projects will have at least the Shared, Pages, and App layers."
- "A public API is a *contract* between a group of modules, like a slice, and the code that uses it."
- "Only the necessary parts of the slice should be exposed" · wildcard `export *` is labelled "BAD CODE BELOW, DON'T DO THIS"
- "only use this notation on the Entities layer" (the `@x` cross-import notation)
- "In v2.1, we recommend starting with pages, and possibly even stopping there."
- "To avoid conflicts, rename **both** `app` and `pages` FSD layers to `_app` and `_pages`, regardless of which router you use." (Usage with Next.js)
- "FSD is primarily intended for frontends … If you need a lot of endpoints, consider separating them into a different package in a monorepo." (Usage with Next.js)

### Next.js 16.4 project structure (20)
- "Next.js is **unopinionated** about how you organize and colocate your project files."
- "a route is **not publicly accessible** until a `page.js` or `route.js` file is added to a route segment."
- "Private folders can be created by prefixing a folder with an underscore: `_folderName`"
- "Route groups can be created by wrapping a folder in parenthesis: `(folderName)`"
- Strategies: "Store project files outside of `app`" · "Store project files in top-level folders inside of `app`" · "Split project files by feature or route"
- "The simplest takeaway is to choose a strategy that works for you and your team and be consistent across the project."

### Hono 4.13 best practices (21)
- "When possible, you should not create "Ruby on Rails-like Controllers"."
- "The issue is related to types. For example, the path parameter cannot be inferred in the Controller without writing complex generics."
- "Use `app.route()` to build a larger application without creating "Ruby on Rails-like Controllers"."

### Turborepo 2.11 and monorepo.tools (22, 23)
- "We recommend starting with splitting your packages into `apps/` for applications and services and `packages/` for everything else, like libraries and tooling." (22)
- "Turborepo does not support nested packages like `apps/**` or `packages/**`" (22)
- "If you ever find yourself writing `../` to get from one package to another, you likely have an opportunity to re-think your approach" (22)
- "Barrel files are files that re-export other files in the same package, creating one entrypoint for the entire package. While they might appear convenient, they're difficult for compilers and bundlers to handle and can quickly lead to performance problems." (22, on the `exports` field)
- "A monorepo is a single repository containing multiple distinct projects, with well-defined relationships." (23)
- "A good monorepo is the opposite of monolithic!" (23)
- "Organizations adopt polyrepos to give teams **autonomy**" · "isolation doesn't eliminate the need for integration. **It just delays it.**" (23)

## Notes created

[[_Project Architectures|Project Architectures]] (entry) · [[Project Architectures Overview]] · [[Project Architectures Dependency Direction and Boundaries]] · [[Project Architectures Layered Architecture]] · [[Project Architectures Hexagonal Ports and Adapters]] · [[Project Architectures Clean Architecture]] · [[Project Architectures Domain-Driven Design Basics]] · [[Project Architectures Feature Folders and Vertical Slices]] · [[Project Architectures Feature-Sliced Design]] · [[Project Architectures Monolith vs Microservices vs Serverless]] · [[Project Architectures Monorepo vs Polyrepo]] · [[Project Architectures Folder Structures for Next.js and Hono]] · [[Project Architectures Choosing an Architecture]]

## Not captured yet

Cockburn's 2024 book *Hexagonal Architecture Explained* · Uncle Bob's book *Clean Architecture* (2017) · Evans's *Domain-Driven Design* book itself (only Fowler's summaries) · onion architecture (Jeffrey Palermo) · CQRS and event sourcing · Simon Brown's C4 model and "modular monoliths" talk · Nx docs
