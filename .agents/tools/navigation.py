"""Check the vault reading journey, or refresh only its generated footers."""
import argparse
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ORDER = Path(__file__).with_name("reading-order.txt")
MARKER = "> [!lesson-nav] "


def journey():
    groups = [block.splitlines() for block in ORDER.read_text().strip().split("\n\n")]
    names = [name for group in groups for name in group]
    files = list((ROOT / "notes").rglob("*.md"))
    paths = {p.stem: p for p in files}
    if len(paths) != len(files):
        raise SystemExit("Duplicate note filenames")
    duplicates = [n for n, count in Counter(names).items() if count > 1]
    # Capture folders have no entry map and stay outside the learning journey.
    topics = {d for d in (ROOT / "notes").iterdir() if (d / f"_{d.name}.md").is_file()}
    expected = {p.stem for p in files if topics.intersection(p.parents)}
    if duplicates or expected != set(names):
        raise SystemExit(f"Duplicates {duplicates}, missing {expected-set(names)}, extra {set(names)-expected}")
    for group in groups:
        entry = group[0]
        if not entry.startswith("_") or any(n.startswith("_") for n in group[1:]):
            raise SystemExit(f"Each group must start with its only map: {entry}")
        folder = paths[entry].parent
        for i, name in enumerate(group):
            if not paths[name].is_relative_to(folder):
                raise SystemExit(f"{name} outside {folder}")
            yield paths[name], entry, i, len(group)-1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    route = list(journey())
    changes = {}
    for pos, (path, entry, step, total) in enumerate(route):
        title = entry[1:]
        if step:
            title += f" · {step} of {total}"
        buttons = []
        if pos:
            buttons.append(f"[[{route[pos-1][0].stem}|← Previous]]")
        if step:
            buttons.append(f"[[{entry}|{'Interview map' if path.parent.name == 'Interview' else 'Topic map'}]]")
        else:
            buttons.append("[[index|All topics]]")
        if pos + 1 < len(route):
            target = route[pos+1][0].stem
            label = target.lstrip("_")
            if not target.startswith("_"):
                label = label.removeprefix(entry[1:] + " - ").removeprefix(entry[1:] + " ")
            buttons.append(f"[[{target}|Next → {label}]]")
        footer = MARKER + title + "\n> " + " · ".join(buttons) + "\n"
        text = path.read_text()
        body, marker, old = text.partition("\n\n" + MARKER)
        if (marker and (len(old.splitlines()) != 2 or not old.splitlines()[1].startswith("> [["))) or MARKER in body:
            raise SystemExit(f"Inspect misplaced or edited footer in {path}")
        updated = (body if marker else body.removesuffix("\n")) + "\n\n" + footer
        if updated != text:
            changes[path] = updated
    print(f"{len(route)} notes, {len(changes)} footers to refresh")
    if changes and not args.write:
        raise SystemExit(1)
    for path, text in changes.items():
        path.write_text(text)


if __name__ == "__main__":
    main()
