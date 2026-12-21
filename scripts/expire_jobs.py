"""Remove expired dated listings using the Kenya calendar date."""
import json
from datetime import datetime, date
from pathlib import Path
from zoneinfo import ZoneInfo

def main():
    path = Path("jobs.json")
    jobs = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(jobs, list):
        raise ValueError("Expected a list of jobs")
    today = datetime.now(ZoneInfo("Africa/Nairobi")).date()
    kept = []
    for job in jobs:
        try:
            deadline = date.fromisoformat(job["deadline"])
        except (KeyError, TypeError, ValueError):
            # Keep malformed records for administrator review, not public display.
            kept.append(job)
            continue
        if deadline >= today:
            kept.append(job)
    if len(kept) != len(jobs):
        path.write_text(json.dumps(kept, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("Expired listings removed:", len(jobs) - len(kept))

if __name__ == "__main__":
    main()
