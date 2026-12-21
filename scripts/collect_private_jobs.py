"""Import dated Kenya vacancies from AjiraPlex's public partner feed.
Only known private employers are included; unknown employers need review.
"""
import json
import urllib.request
from urllib.parse import urlparse
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path

BASE = "https://www.ajiraplex.com/partners/jobs/feed.json?country=KE&limit=50&page=1&partner=petech-solutions"
FILE = Path("jobs.json")
# Explicit employer allowlist; do not infer sector from a job title.
PRIVATE_EMPLOYERS = {"kcb bank kenya limited"}

def main():
    today = datetime.now(ZoneInfo("Africa/Nairobi")).date()
    url, seen, found = BASE, set(), {}
    while url:
        parsed = urlparse(url)
        if (parsed.scheme != "https" or parsed.netloc != "www.ajiraplex.com"
                or parsed.path != "/partners/jobs/feed.json" or url in seen
                or len(seen) >= 100):
            raise ValueError("Unexpected feed pagination; keeping previous data")
        seen.add(url)
        req = urllib.request.Request(url, headers={"User-Agent": "PETECH-Vacancies/1.0", "Accept": "application/json"})
        with urllib.request.urlopen(req, timeout=45) as response:
            data = json.loads(response.read(8_000_000))
        if data.get("version") != 1 or not isinstance(data.get("jobs"), list):
            raise ValueError("Unexpected feed format; keeping previous data")
        for j in data["jobs"]:
            if not isinstance(j, dict) or j.get("country") != "KE":
                continue
            company = str(j.get("company") or "").strip()
            if company.casefold() not in PRIVATE_EMPLOYERS:
                continue
            try:
                # Feed timestamps are UTC; use Kenya's calendar date.
                deadline = datetime.fromisoformat(j["deadline"].replace("Z", "+00:00"))
                if deadline.tzinfo is None:
                    continue
                deadline = deadline.astimezone(ZoneInfo("Africa/Nairobi")).date()
                job_id = str(j["id"])
                title = str(j["title"]).strip()
                link = str(j["url"])
                target = urlparse(link)
                if not job_id or not title or deadline < today or target.scheme != "https" or target.netloc != "www.ajiraplex.com":
                    continue
            except (KeyError, TypeError, ValueError):
                continue
            found[job_id] = {"title": title, "employer": company,
                "location": j.get("locationLabel") or "Kenya", "sector": "private",
                "deadline": deadline.isoformat(), "url": link, "source": "ajiraplex",
                "source_id": job_id}
        url = data.get("next")
        if url is not None and not isinstance(url, str):
            raise ValueError("Invalid next page")
    old = json.loads(FILE.read_text(encoding="utf-8"))
    if not isinstance(old, list):
        raise ValueError("Expected a list")
    # Replace this source only after all pages have been retrieved successfully.
    result = [j for j in old if j.get("source") != "ajiraplex"] + list(found.values())
    FILE.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("Imported", len(found), "private-sector listings from AjiraPlex")

if __name__ == "__main__":
    main()
