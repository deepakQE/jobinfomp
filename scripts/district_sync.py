"""Read Indian recruitment boards. Dry run unless --apply is explicit."""
from pathlib import Path
import argparse
import json
import os
import re
import sys
from datetime import datetime
from html.parser import HTMLParser
from urllib.request import HTTPRedirectHandler, Request, build_opener

if __package__:
    from .national import CENTRAL, parse_national
else:
    from national import CENTRAL, parse_national

STATES = json.loads((Path(__file__).resolve().parents[1] / "data/boards.json").read_text())
BOARDS = dict(CENTRAL)
for district in STATES:
    lang = "en/" if district in {"betul", "indore", "mysuru", "kottayam", "ghaziabad"} else ""
    BOARDS[district] = f"https://{district}.nic.in/{lang}notice_category/recruitment/"
PDF = re.compile(r"https://cdn\.s3waas\.gov\.in/[a-zA-Z0-9]+/uploads/\d{4}/\d{2}/(\d+)\.pdf")


class Table(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows, self.words, self.cell = [], [], None
        self.cells, self.links = [], []

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.cells, self.links = [], []
        if tag in ("td", "th"):
            self.cell = []
        if tag == "a" and self.cell is not None:
            href = dict(attrs).get("href") or ""
            if ".pdf" in href.lower() or "/active-examinations/" in href:
                self.links.append(href)

    def handle_data(self, data):
        self.words.append(data)
        if self.cell is not None:
            self.cell.append(data)

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.cells.append(" ".join(" ".join(self.cell).split()))
            self.cell = None
        if tag == "tr":
            self.rows.append((self.cells, self.links))


def parse(district, html):
    table = Table()
    table.feed(html)
    if district in CENTRAL:
        return parse_national(district, table.rows)
    text = " ".join(" ".join(table.words).lower().split())
    if "recruitment" not in text or district not in re.sub(r"[^a-z]", "", text) or "next page" in text or re.search(r'/page/\d+|rel=["\']next', html):
        raise ValueError("Unexpected board or pagination; prior data retained")
    header = ["title", "description", "start date", "end date", "file"]
    records = {}
    found = False
    for cells, links in table.rows:
        if [c.lower() for c in cells] == header:
            found = True
            continue
        if not found:
            continue
        if len(cells) != 5 or not cells[0] or len(set(links)) != 1:
            raise ValueError("Unexpected notice row")
        match = PDF.fullmatch(links[0])
        if not match:
            raise ValueError("Unsupported document host or path")
        start, end = [datetime.strptime(c, "%d/%m/%Y").date() for c in cells[2:4]]
        slug = f"district-{district}-{match[1]}"
        if end < start or slug in records:
            raise ValueError("Conflicting listing")
        records[slug] = dict(slug=slug, title=cells[0], pdf=links[0], source_url=BOARDS[district],
                             posted_date=start.isoformat(), notice_end=end.isoformat())
    if not records and "sorry, no notice matched this category" not in text:
        raise ValueError("No recognised board")
    return list(records.values())


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def sync(district, apply):
    opener = build_opener(NoRedirect)
    with opener.open(Request(BOARDS[district], headers={"User-Agent": "JobInfoMP/1.0"}), timeout=10) as response:
        html = response.read(2_000_001)
    if len(html) > 2_000_000 or b"</html>" not in html.lower():
        raise ValueError("Incomplete board")
    rows = parse(district, html.decode("utf-8"))
    print(district, len(rows), "notices")
    if not apply:
        return
    url = os.environ["SUPABASE_URL"].rstrip("/")
    key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    if not re.fullmatch(r"https://[a-z0-9]+\.supabase\.co", url) or not key:
        raise ValueError("Missing database configuration")
    request = Request(url + "/rest/v1/rpc/sync_district",
                      data=json.dumps(dict(p_district=district, entries=rows)).encode(),
                      headers={"apikey": key, "Authorization": "Bearer " + key, "Content-Type": "application/json"})
    with opener.open(request, timeout=20) as response:
        print(district, int(response.read()), "changes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--board", choices=BOARDS)
    args = parser.parse_args()
    failed = False
    for name in ([args.board] if args.board else BOARDS):
        try:
            sync(name, args.apply)
        except (OSError, ValueError, KeyError) as error:
            print(name, type(error).__name__, str(error)[:100], file=sys.stderr)
            failed = True
    sys.exit(int(failed))
