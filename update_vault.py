"""Copies the website's code into the Obsidian vault, so it can be read there.

Run it after changing code:  .venv/bin/python update_vault.py
It never copies the secret key or the database.
"""
from pathlib import Path

HERE = Path(__file__).resolve().parent
VAULT = Path.home() / (
    "Library/Mobile Documents/iCloud~md~obsidian/Documents/Ai Projects (Planning/Notes)/Volunteer App Plan/9 Coding vault"
)
LANGUAGES = {".py": "python", ".html": "html", ".css": "css", ".js": "js", ".svg": "xml", ".txt": "text", ".md": "markdown"}
SETUP = ["requirements.txt", ".gitignore", "manage.py", "README.md", "update_vault.py", "config/*.py"]

# Note name: (what it does, related notes, which files)
NOTES = {
    "Code 1 - Setup": ("Starts the website and holds its settings.", "[[Server]], [[Programming language]]", SETUP),
    "Code 2 - Programs": ("Stores programs, picks which ones a student sees, and runs the admin page.", "[[Finding programs]], [[Database]], [[Request-response cycle]]", ["programs/*.py", "programs/m*/**/*.py"]),
    "Code 3 - Pages": ("The town, the places and each program's page.", "[[Finding programs]], [[HTML]], [[Components]]", ["programs/templates/**/*.html"]),
    "Code 4 - Look": ("Colours, layout and movement for every page.", "[[CSS]], [[Responsive design]]", ["programs/static/**/*.css"]),
    "Code 5 - Movement": ("Slides between picking and places, and updates the results as students tap.", "[[JavaScript]], [[State]]", ["programs/static/**/*.js"]),
    "Code 6 - Drawings": ("The buildings, mountains, cloud and bus, drawn with code.", "[[Your Town]], [[Components]]", ["programs/**/*.svg"]),
    "Code 7 - Accounts": ("Sign-up, login, forgot password and My account.", "[[Accounts]], [[Authentication]], [[Authorization]]", ["accounts/**/*"]),
    "Code 8 - My list": ("Places a student saved, applied to and joined, plus their private shift journal.", "[[Applying or joining]], [[Logging hours]], [[Database]], [[Authorization]]", ["mylist/**/*"]),
}


def files_for(patterns):
    found = []
    for pattern in patterns:
        for path in sorted(HERE.glob(pattern)):
            if path.is_file() and (path.suffix in LANGUAGES or path.name == ".gitignore") and path not in found:
                found.append(path)
    return found


def main():
    key_file = HERE / ".secret_key"
    secret = key_file.read_text().strip() if key_file.exists() else None
    pages = {}
    for name, (about, related, patterns) in NOTES.items():
        parts = [f"# {name}", f"**What it does:** {about}", f"**Related:** [[Coding vault for project]], {related}"]
        parts.append("*This is a copy. Change the real file in the `volunteer-app` folder, then run `update_vault.py`.*")
        empty = []
        for path in files_for(patterns):
            text, place = path.read_text(encoding="utf-8"), path.relative_to(HERE).as_posix()
            if not text:
                empty.append(f"- `{place}`")
                continue
            parts.append(f"## {place}\n````{LANGUAGES.get(path.suffix, 'text')}\n{text.rstrip(chr(10))}\n````")
        if empty:
            parts.append("## Empty files\nPython needs these to exist, with nothing in them.\n" + "\n".join(empty))
        pages[name] = "\n\n".join(parts) + "\n"
    if secret and any(secret in page for page in pages.values()):
        raise SystemExit("Stopped: the secret key is in the code. Nothing was copied.")
    VAULT.mkdir(exist_ok=True)
    for name, page in pages.items():
        (VAULT / f"{name}.md").write_text(page, encoding="utf-8")
    print(f"Copied {len(pages)} code notes into the vault.")


if __name__ == "__main__":
    main()
