"""Collect public PSC advert rows. Keep existing data on fetch/parse failure."""
import json, re, urllib.request
from html.parser import HTMLParser
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path

URL = "https://www.psckjobs.go.ke/ActiveJobsAdverts.aspx"
FILE = Path("jobs.json")
today = datetime.now(ZoneInfo("Africa/Nairobi")).date()

class Rows(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows, self.row, self.cell = [], None, None
    def handle_starttag(self, tag, attrs):
        if tag == "tr": self.row = []
        if tag in ("td", "th") and self.row is not None: self.cell = []
    def handle_data(self, data):
        if self.cell is not None: self.cell.append(data)
    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.row.append(" ".join(" ".join(self.cell).split()))
            self.cell = None
        if tag == "tr" and self.row is not None:
            self.rows.append(self.row)
            self.row, self.cell = None, None

def main():
    req = urllib.request.Request(URL, headers={"User-Agent": "PETECH-Vacancies/1.0"})
    with urllib.request.urlopen(req, timeout=45) as response:
        page = response.read(4_000_000).decode("utf-8", errors="replace")
    parser = Rows()
    parser.feed(page)
    found = []
    for row in parser.rows:
        if len(row) < 10 or not re.fullmatch(r"\d+/\d{4}", row[1]): continue
        try: deadline = datetime.strptime(row[9], "%d-%m-%Y").date()
        except ValueError: continue
        if deadline < today: continue
        found.append({"title": row[2], "employer": row[4], "location": "Kenya",
                      "sector": "government", "deadline": deadline.isoformat(),
                      "url": URL, "source": "psc", "advert": row[1]})
    if not found:
        raise RuntimeError("No parseable active PSC adverts; preserving existing data for review")
    old = json.loads(FILE.read_text())
    if not isinstance(old, list): raise ValueError("Expected a list")
    # Preserve manually managed and other-source records.
    result = [j for j in old if j.get("source") != "psc"]
    result += list({j["advert"]: j for j in found}.values())
    FILE.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
    print("Collected", len(found), "PSC rows")
if __name__ == "__main__": main()
