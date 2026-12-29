import re
from pathlib import Path

HTML = (Path(__file__).resolve().parent.parent / "site" / "index.html").read_text(encoding="utf-8")
ARTICLES = re.findall(r'<article data-category="([^"]+)">(.*?)</article>', HTML, re.S)


def test_has_news_section():
    assert 'id="news"' in HTML


def test_contains_three_articles():
    assert HTML.count("<article") >= 3
    assert len(ARTICLES) == HTML.count("<article"), "у каждой новости должна быть категория"


def test_every_article_has_date_title_and_text():
    for _, body in ARTICLES:
        assert re.search(r'<time datetime="\d{4}-\d{2}-\d{2}">', body)
        assert re.search(r"<h3>[^<]+</h3>", body)
        assert re.search(r"<p>[^<]+</p>", body)


def test_filter_matches_categories():
    buttons = set(re.findall(r'data-filter="([^"]+)"', HTML))
    assert buttons == {category for category, _ in ARTICLES} | {"all"}
