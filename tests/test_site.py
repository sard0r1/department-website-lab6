import re
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site"
HTML = (SITE / "index.html").read_text(encoding="utf-8")


def test_page_has_department_title():
    assert "Кафедра" in HTML
    assert HTML.count("<h1") == 1


def test_has_responsive_meta():
    assert 'name="viewport"' in HTML


def test_local_links_exist():
    for page in SITE.glob("*.html"):
        text = page.read_text(encoding="utf-8")
        ids = set(re.findall(r'id="([^"]+)"', text))
        for link in re.findall(r'(?:href|src)="([^"]+)"', text):
            if re.match(r"(https?:|mailto:|data:)", link):
                continue
            name, _, anchor = link.partition("#")
            assert not name or (SITE / name).exists(), f"{page.name}: нет файла {link}"
            if not name:
                assert anchor in ids, f"{page.name}: нет раздела #{anchor}"
