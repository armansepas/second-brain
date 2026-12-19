---
type: howto
status: draft
sources: ["[[src 2026-12-16 python and uv]]"]
created: 2026-12-16
updated: 2026-12-16
verified:
review_after: 2027-06-16
generated_by: "gpt-6.3-astra · medium · Codex (T3 Code)"
levels: [junior]
aliases: []
tags: [enriched, python]
---

# Python Setup with uv

> [!abstract] Start with an empty folder and finish with a program you can run twice. A terminal accepts commands. Python is the interpreter that reads your program. uv installs Python and chooses the environment for each project.[^1]

## Install once

Open Terminal on macOS or Linux, or PowerShell on Windows. Type `uv --version` and press Enter. If it prints 0.13.16 or newer, skip installation. This guide uses **uv 0.13.16** and **Python 3.15.3** (16 December 2026). An older uv may lack this Python build.[^1]

Choose **one** official installer. These commands execute a downloaded script. [Inspect it first](https://docs.astral.sh/uv/getting-started/installation/) or use a listed package manager if you prefer.

```sh
# macOS or Linux
curl -LsSf https://astral.sh/uv/0.13.16/install.sh | sh
```

```powershell
# Windows PowerShell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/0.13.16/install.ps1 | iex"
```

Reopen the terminal. If the command is still missing, read the installer's PATH instructions. PATH is the list of folders searched for commands. Use `command -v uv` on Unix or `Get-Command uv` in PowerShell to spot an older copy. Upgrade via the original installer or package manager.

## Make a project

Run these lines one at a time in a folder where you keep projects. The second command creates a **new** directory. The third changes the terminal's current directory.[^1]

```sh
uv --version
uv python install 3.15.3
uv init --python 3.15.3 --vcs none first-board
cd first-board
uv run first-board
uv run python -c "import sys; print(sys.executable)"
```

Expect `Hello from first-board!` and a path inside `.venv`. The last line asks Python to run a short instruction and print its own location. A **virtual environment** is a project-specific place for Python and installed packages. With `uv run`, you can leave it unactivated.

```mermaid
flowchart LR
 A["Terminal in first-board"] --> B["uv run"]
 B --> C["Project .venv"]
 C --> D["Python runs your file"]
```
*The environment belongs to the project. Your working directory tells uv where to start looking.*[^1]

## Find your bearings

Open the whole `first-board` folder in your editor. Choose the interpreter printed above if asked.

| File | Why it exists |
|---|---|
| `.python-version` | The requested interpreter version |
| `pyproject.toml` | The project description, Python requirement, dependencies and command |
| `src/first_board/__init__.py` | The generated package containing the function that prints the greeting |
| `uv.lock` | Resolved versions after the first run. Share this with teammates |
| `.venv/` | Rebuildable local environment. Keep it out of Git |

> [!ai] Verified on Linux
> Ran the project commands with uv 0.13.16 and CPython 3.15.3. The platform installer commands are from Astral. The lab used an isolated uv binary.

Leave the terminal here and open [[Python First File and REPL]].

## Check yourself

> [!question]- Which command do you repeat tomorrow?
> From the project directory, run `uv run first-board`. Initialization is a one-time step.

> [!question]- The editor cannot import an installed package. What evidence do you compare?
> Compare its interpreter path with the final command above. Then check the dependency is in this project.

## Related

[[Python First File and REPL]] · [[Python Projects with uv]] · [[_Python]]

[^1]: [[src 2026-12-16 python and uv]] — uv installation, Python versions, project creation, layout and running commands.

> [!lesson-nav] Python · 1 of 54
> [[_Python|← Previous]] · [[_Python|Topic map]] · [[Python First File and REPL|Next → First File and REPL]]
