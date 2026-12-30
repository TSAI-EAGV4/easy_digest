"""The debate screen, written in Python with Prefab (https://prefab.prefect.io).

The extension shows it inside its panel, so it has to work at 350 px: the article's points sit
beside the replies when there is room, and above them when there isn't.
"""

from collections import Counter
from datetime import datetime
from typing import Literal
from urllib.parse import quote as escape, urlsplit

from prefab_ui.app import PrefabApp
from prefab_ui.components import H2, H3, Accordion, AccordionItem, Div, Link, Span, Text, Tooltip

from library import SIDES, STANCES, Debate, site

ANSWERS = {"yes": "Yes", "depends": "It depends", "no": "No"}
SAYS = {"agrees": "agrees", "partly": "partly agrees", "disagrees": "disagrees"}
MARKS = {"agrees": "✓", "partly": "~", "disagrees": "✕"}
SUMMARY = (("common_ground", "They agree that"), ("still_disputed", "They disagree about"), ("left_out", "Your article doesn't mention"))

# The panel's own colors and type (src/ui/styles.css), so the screen looks like part of it.
CSS = [
    """
    :root { --d-bg: #fbfaf7; --d-text: #1f2421; --d-muted: #5d6460; --d-line: #dedbd3; --d-own: #e5efeb;
            --d-yes: #2f6858; --d-mid: #5d6460; --d-no: #a4473b;
            --f-yes: #0a8a6c; --f-mid: #b5b2a9; --f-no: #c8452f; --f-ink: #1f2421; } /* f: fills, told apart also by color-blind readers */
    .dark { --d-bg: #161917; --d-text: #e6e9e7; --d-muted: #a3aba6; --d-line: #353c38; --d-own: #223129;
            --d-yes: #a3d0c1; --d-mid: #a3aba6; --d-no: #e59a8f;
            --f-yes: #1a9c7c; --f-mid: #6b736e; --f-no: #d4553f; --f-ink: #fff; }
    html, body, #root { background: var(--d-bg) !important; min-height: 0 !important; height: auto !important; }
    body { margin: 0; display: flow-root; overflow-wrap: anywhere; }
    #root, #root > *, .pf-app-root { padding: 0 !important; max-width: none !important; }
    .d { color: var(--d-text); font: 15px/1.5 -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    @media (min-width: 1000px) { .d { max-width: 860px; margin: 0 auto; padding: 24px 0; } } /* on a page of its own */
    .d p, .d a, .d span { font-size: inherit; line-height: inherit; margin: 0; }
    .d .line { display: block; }
    .d h2, .d h3 { font-family: 'Iowan Old Style', Charter, Georgia, serif; font-weight: 700; letter-spacing: 0; border: 0; padding: 0; }
    .d h2 { font-size: 23px; line-height: 1.25; margin: 0 0 14px; }
    .d h3 { margin: 0; }
    .d h3.part { font-size: 19px; line-height: 1.3; margin: 30px 0 10px; }
    .d a { color: inherit; font-weight: 600; text-decoration: underline; text-decoration-color: var(--d-line); text-underline-offset: 3px; }
    .d a:hover { text-decoration-color: currentColor; }
    .d .quiet { color: var(--d-muted); font-size: 13.5px; }
    .d .name { font-weight: 600; }
    .is-yes, .is-agrees { --tone: var(--d-yes); } .is-depends, .is-partly { --tone: var(--d-mid); } .is-no, .is-disagrees { --tone: var(--d-no); }
    .tone { color: var(--tone); font-weight: 700; }

    .voice { display: grid; grid-template-columns: auto 1fr; gap: 0 8px; padding: 11px 12px; border-top: 1px solid var(--d-line); }
    .voice .line, .voice .read { grid-column: 1 / -1; }
    .d a.read { justify-self: start; display: inline-block; margin-top: 6px; padding: 3px 11px; border: 1px solid var(--d-line); border-radius: 99px;
                font-size: 13px; line-height: 1.5; text-decoration: none; color: var(--d-yes); background: var(--d-bg); }
    .d a.read:hover { border-color: currentColor; }
    .voice.own { background: var(--d-own); border: 0; border-radius: 10px; }
    .voice.own + .voice { border-top: 0; }

    .verdict { margin: 0 0 18px; }
    .d .bar { display: flex; gap: 2px; margin: 7px 0 6px; }
    .bar > * { height: 12px; flex: 1; background: var(--fill); }
    .bar > :first-child { border-radius: 4px 0 0 4px; } .bar > :last-child { border-radius: 0 4px 4px 0; } .bar > :only-child { border-radius: 4px; }
    .keys { display: flex; flex-wrap: wrap; gap: 2px 16px; font-size: 14px; }
    .key { display: inline-flex; align-items: center; gap: 6px; }
    .dot { width: 10px; height: 10px; border-radius: 3px; background: var(--fill); }
    .f-yes, .f-agrees { --fill: var(--f-yes); } .f-depends, .f-partly { --fill: var(--f-mid); --ink: var(--f-ink); } .f-no, .f-disagrees { --fill: var(--f-no); }
    .map { margin: 12px 0; }
    .map .row { padding: 5px 0; }
    .cells { display: flex; gap: 2px; margin-top: 3px; }
    .cells > * { flex: 1; display: block; }
    .head { text-align: center; }
    .d .cell { display: block; height: 26px; border-radius: 4px; background: var(--fill, none); color: var(--ink, #fff); font: 700 14px/26px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-align: center; }
    .cell:not([class*='f-']) { box-shadow: inset 0 0 0 1px var(--d-line); }
    .pf-tooltip-content { max-width: min(320px, calc(100vw - 24px)); }
    .key .cell { flex: none; width: 18px; height: 18px; font-size: 11px; line-height: 18px; }
    .number { color: var(--d-muted); font-weight: 600; }

    .point { padding: 14px 0; border-top: 1px solid var(--d-line); }
    .own-point { background: var(--d-own); border-radius: 10px; padding: 11px 13px; align-self: start; }
    .replies { padding: 12px 0 0 13px; }
    .reply + .reply { margin-top: 14px; }
    .reply { border-left: 3px solid var(--tone); padding-left: 11px; }
    .heads { display: none; }
    .d .pf-accordion-item { border: 0; }
    .d .pf-accordion-trigger { padding: 3px 0; justify-content: flex-start; gap: 5px; background: none; font: 500 13.5px/1.5 -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: var(--d-muted); }
    .d .pf-accordion-trigger svg { margin: 0; }
    .d .pf-accordion-content { font-size: 14px; color: var(--d-text); }
    .d .quote { color: var(--d-text); font-family: 'Iowan Old Style', Charter, Georgia, serif; font-size: 15px; }
    @media (min-width: 560px) {
      .heads, .pair { display: grid; grid-template-columns: 2fr 3fr; gap: 20px; }
      .heads { color: var(--d-muted); font-size: 13.5px; font-weight: 600; padding-bottom: 6px; }
      .replies { padding: 0; }
      .map .row { display: grid; grid-template-columns: 2fr 3fr; gap: 20px; align-items: center; } .cells { margin: 0; }
      .voice { grid-template-columns: 6em 1fr; } .voice .line, .voice .read { grid-column: 2; }
    }
    .note { margin-top: 10px; }
    .saved { display: block; padding: 13px 0; border-top: 1px solid var(--d-line); }
    """
]


def plain(text: str) -> str:
    """Text from the web must stay text: Prefab would fill in {{ templates }}, and <!-- can break the page."""
    return text.replace("{{", "{\u200b{").replace("}}", "}\u200b}").replace("<!--", "<\u200b!--")


def day(iso: str) -> str:
    return datetime.fromisoformat(iso).strftime("%d %b %Y").lstrip("0")


def at_quote(url: str, quote: str) -> str:
    """The source's address, opened at the quoted words (browsers ignore this if they can't find them)."""
    if urlsplit(url).path.lower().endswith(".pdf"):
        return url
    words = quote.strip(" .…\"'“”‘’").split()
    ends = [words] if len(words) <= 8 else [words[:4], words[-4:]]
    text = ",".join(escape(" ".join(w), safe="").replace("-", "%2D") for w in ends)
    return f"{url}{'' if '#' in url else '#'}:~:text={text}"


def _read(label: str, url: str) -> None:
    Link(label, href=plain(url), target="_blank", css_class="read")


def _voice(side: str, name: str, url: str, position: str, own: bool = False) -> None:
    """One line of the overview: the answer, who gives it, and why."""
    with Div(css_class=f"voice is-{side}{' own' if own else ''}"):
        Text(ANSWERS[side], css_class="tone")
        Text(plain(name), css_class="name")
        Text(plain(position), css_class="line")
        if url.startswith("http"):  # not a local PDF
            _read("Read the article" if own else "Read the source", url)


def _order(d: Debate) -> list:
    """The sources, those that answer differently from the article first."""
    return sorted(d.sources, key=lambda s: (s.side == d.page_side, SIDES.index(s.side)))


def _verdict(d: Debate) -> None:
    """How the other sources answer, at a glance: one block per source."""
    count = Counter(s.side for s in d.sources)
    given = [side for side in SIDES if count[side]]
    with Div(css_class="verdict"):
        Text(f"What {len(d.sources)} other source{'s' * (len(d.sources) > 1)} say{'s' * (len(d.sources) == 1)}", css_class="quiet line")
        with Div(css_class="bar"):
            for side in given:
                for _ in range(count[side]):
                    Div(css_class=f"bar-part f-{side}")
        with Div(css_class="keys"):
            for side in given:
                with Div(css_class="key"):
                    Div(css_class=f"dot f-{side}")
                    Text(f"{count[side]} {ANSWERS[side].lower()}")


def _map(d: Debate) -> None:
    """One row per source, one box per point of the article: who agrees with what."""
    H3("Who agrees with your article", css_class="part")
    Text(f"One box for each of the {len(d.arguments)} points below. Hover a box for the reason." if len(d.arguments) > 1 else "One box for the point below. Hover it for the reason.", css_class="quiet line")
    with Div(css_class="map"):
        with Div(css_class="row"):
            Text("Point", css_class="who quiet")
            with Div(css_class="cells quiet"):
                for n in range(1, len(d.arguments) + 1):
                    Text(str(n), css_class="head")
        for s in _order(d):
            replies = {r.argument: r for r in s.replies}
            with Div(css_class="row"):
                Text(plain(s.name), css_class="who name")
                with Div(css_class="cells"):
                    for n in range(1, len(d.arguments) + 1):
                        if r := replies.get(n):
                            with Tooltip(plain(f"{s.name} {SAYS[r.stance]} with point {n}. {r.reason}"), delay=0):
                                Text(MARKS[r.stance], css_class=f"cell f-{r.stance}")
                        else:
                            Text("", css_class="cell")
    with Div(css_class="keys quiet"):
        for stance in reversed(STANCES):
            with Div(css_class="key"):
                Text(MARKS[stance], css_class=f"cell f-{stance}")
                Text(SAYS[stance].capitalize())
        with Div(css_class="key"):
            Text("", css_class="cell")
            Text("Doesn't mention it")


def _point(d: Debate, n: int, argument: str) -> None:
    """One point of the article, and what the others say about it."""
    with Div(css_class="point pair"):
        with Div(css_class="own-point"):
            Span(f"{n}. ", css_class="number")
            Span(plain(argument))
        with Div(css_class="replies"):
            replies = [(s, r) for s in d.sources for r in s.replies if r.argument == n]
            if not replies:
                Text("The other sources don't talk about this.", css_class="quiet")
            for s, r in sorted(replies, key=lambda x: STANCES.index(x[1].stance), reverse=True):
                with Div(css_class=f"reply is-{r.stance}"):
                    with Div():
                        Span(plain(s.name), css_class="name")
                        Span(f" {SAYS[r.stance]}", css_class="tone")
                    Text(plain(r.reason), css_class="line")
                    with Accordion(collapsible=True):
                        with AccordionItem("Show the quote", value="quote"):
                            Text(plain(f"“{r.quote}”"), css_class="quote line")
                            Text(plain(f"{s.title}, {site(s.url)}"), css_class="quiet line")
                    _read("Read it in the source", at_quote(s.url, r.quote))


def _mode(dark: bool) -> Literal["light", "dark"]:
    return "dark" if dark else "light"


def debate(d: Debate, link, dark: bool = False) -> PrefabApp:
    """One debate. `link(id)` is the address of a debate's page, `link()` of the list."""
    with PrefabApp(title=plain(d.question), css=CSS, mode=_mode(dark)) as app:
        with Div(css_class="d"):
            H2(plain(d.question))
            _verdict(d)
            _voice(d.page_side, "Your article", d.page_url, d.page_position, own=True)
            for s in _order(d):
                _voice(s.side, s.name, s.url, s.position)

            _map(d)

            H3("Point by point", css_class="part")
            with Div(css_class="heads"):
                Text("Your article says")
                Text("Others reply")
            for n, argument in enumerate(d.arguments, 1):
                _point(d, n, argument)

            H3("In short", css_class="part")
            for field, title in SUMMARY:
                with Div(css_class="note"):
                    Text(title, css_class="name line")
                    Text(plain(getattr(d, field)), css_class="line")
            with Div(css_class="note quiet"):
                Text("Quotes are checked against each source. The yes and no answers are the AI's reading.", css_class="line")
                Link("See all your debates", href=link())
    return app


def overview(debates: list[Debate], link, dark: bool = False) -> PrefabApp:
    with PrefabApp(title="Your debates", css=CSS, mode=_mode(dark)) as app:
        with Div(css_class="d"):
            H2("Your debates")
            if not debates:
                Text("Nothing saved yet. Open an article and start one in the Debate tab.")
            for d in debates:
                count = Counter(s.side for s in d.sources)
                with Div(css_class="saved"):
                    Link(plain(d.question), href=link(d.id))
                    Text(plain(f"{d.page_title}, {site(d.page_url)}"), css_class="quiet line")
                    others = ", ".join(f"{count[side]} say{'s' * (count[side] == 1)} {ANSWERS[side].lower()}" for side in SIDES if count[side])
                    Text(f"Your article says {ANSWERS[d.page_side].lower()}. Others: {others}. Saved {day(d.updated)}.", css_class="quiet line")
    return app
