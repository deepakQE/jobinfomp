import unittest
from scripts.district_sync import parse

HTML = """Betul Recruitment<table><tr><th>Title</th><th>Description</th>
<th>Start Date</th><th>End Date</th><th>File</th></tr>
<tr><td>College &amp; training</td><td></td><td>16/12/2026</td><td>20/01/2027</td>
<td><a href="https://cdn.s3waas.gov.in/s123/uploads/2026/12/17975797441205.pdf">View</a></td></tr></table>"""


class BoardTests(unittest.TestCase):
    def test_listing(self):
        row, = parse("betul", HTML)
        self.assertEqual(row["notice_end"], "2027-01-20")
        self.assertEqual(row["slug"], "district-betul-17975797441205")
        self.assertEqual(row["title"], "College & training")
        self.assertNotIn("last_date", row)

    def test_explicit_empty(self):
        self.assertEqual(parse("indore", "Indore Recruitment Sorry, no notice matched this category."), [])

    def test_reject_unexpected_changes(self):
        for doc in [HTML.replace("gov.in", "example.org"), HTML.replace("2027", "2025"),
                    HTML + HTML, HTML + "/page/2/", "Betul Recruitment missing data"]:
            with self.assertRaises(ValueError):
                parse("betul", doc)

    def test_national_boards(self):
        upsc = '<tr><td><a href="/active-examinations/test-1/">Example</a></td><td>01</td><td>27 Feb 2027</td><td>5 Jan 2027, 06:00 PM</td></tr>'
        exam, = parse("upsc", upsc)
        self.assertEqual(exam["close_time"], "18:00")
        self.assertEqual(exam["exam_date"], "2027-02-27")
        isro = "<tr><td>1</td><td>Test</td><td>ICRB:01/2026</td><td>July 27, 2026</td><td>August 20, 2026</td><td></td></tr>"
        job, = parse("isro", isro)
        self.assertEqual(job["notice_end"], "2026-08-20")
        with self.assertRaises(ValueError):
            parse("upsc", upsc.replace("/active-examinations/", "https://example.com/active-examinations/"))
