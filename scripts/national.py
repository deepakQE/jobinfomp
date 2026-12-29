"""National boards expose examination or recruitment tables, not district notices."""
import re
from datetime import datetime
from urllib.parse import urljoin

CENTRAL = {
    "upsc": "https://www.upsc.gov.in/active-examinations/",
    "isro": "https://www.isro.gov.in/CurrentOpportunities.html",
}


def parse_national(board, rows):
    records = {}
    for cells, links in rows:
        if board == "upsc":
            if len(cells) != 4 or not re.match(r"^\d{1,2} [A-Za-z]{3} \d{4}", cells[2]):
                continue
            if cells[3] in ("NA", "—", "-", ""):
                continue
            title, _, exam, deadline = cells
            end = datetime.strptime(deadline, "%d %b %Y, %I:%M %p")
            link = next((urljoin(CENTRAL[board], url) for url in links if "/active-examinations/" in url), "")
            match = re.fullmatch(r"https://(?:www\.)?upsc\.gov\.in/active-examinations/([a-z0-9-]+)/?", link)
            if not match:
                raise ValueError("Unexpected UPSC detail link")
            code = match[1]
            row = dict(exam_date=datetime.strptime(exam, "%d %b %Y").date().isoformat(),
                       close_time=end.strftime("%H:%M"), source_url=link)
        else:
            if len(cells) != 6 or not cells[0].isdigit() or not cells[1] or not cells[2]:
                continue
            _, title, number, opened, deadline, _ = cells
            if not re.search(r"20\d\d", deadline):
                continue
            try:
                start = datetime.strptime(opened, "%B %d, %Y")
                end = datetime.strptime(deadline, "%B %d, %Y")
            except ValueError:
                continue
            if end < start:
                raise ValueError("Invalid application window")
            code = re.sub("[^a-z0-9]+", "-", number.lower()).strip("-")
            title = f"{title} · {number}"
            row = dict(posted_date=start.date().isoformat(), source_url=CENTRAL[board])
        slug = f"india-{board}-{code}"
        entry = dict(slug=slug, title=title, notice_end=end.date().isoformat(), pdf="", **row)
        if slug in records and records[slug] != entry:
            raise ValueError("Conflicting advertisement")
        records[slug] = entry
    if not records:
        raise ValueError("No matching national listings, keeping previous data")
    return list(records.values())
