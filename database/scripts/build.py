from pathlib import Path

DB_DIR = Path(__file__).resolve().parent.parent
MODULES_DIR = DB_DIR / "modules"
OUTPUT_FILE = DB_DIR / "Team_53.sql"

files = sorted(MODULES_DIR.rglob("*.sql"))
out = []
for f in files:
    text = f.read_text(encoding="utf-8").rstrip()
    if not text.upper().endswith("GO"):
        text += "\nGO"
    out.append(f"\n{text}\n")

OUTPUT_FILE.write_text("\n".join(out), encoding="utf-8")
