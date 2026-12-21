"""Generate stable replay fixtures for the public website."""
import json
from pathlib import Path
from .patterns import PATTERNS

def main():
    target=Path(__file__).resolve().parents[1]/"docs"/"data"/"patterns.json"
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(json.dumps([p() for p in PATTERNS],ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(target)

if __name__=="__main__":
    main()
