"""The debate screen, written in Python with Prefab (https://prefab.prefect.io)."""

from collections import Counter
from datetime import datetime
from urllib.parse import urlsplit

from prefab_ui.app import PrefabApp
from prefab_ui.components import (
    H2, H3, Accordion, AccordionItem, Alert, AlertDescription, AlertTitle, Badge, BlockQuote, Card, CardContent, CardHeader,
    CardTitle, Column, Grid, Link, Muted, Row, Tab, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Tabs, Text,
)

from library import SIDES, STANCES, Debate

SIDE_NAMES = {"for": "For", "mixed": "It depends", "against": "Against"}
SIDE_COLORS = {"for": "#1baf7a", "mixed": "#eda100", "against": "#e34948"}
TALLY = {"agrees": ("agrees", "agree"), "partly": ("partly agrees", "partly agree"), "disagrees": ("disagrees", "disagree")}
STANCE_NAMES = {"agrees": "Agrees", "partly": "Partly", "disagrees": "Disagrees"}
BADGES = {"agrees": "success", "partly": "warning", "disagrees": "destructive", "for": "success", "mixed": "warning", "against": "destructive"}
CSS = ["body { overflow-wrap: anywhere }", *(f".side-{side} {{ border-top: 4px solid {color}; padding-top: 12px }}" for side, color in SIDE_COLORS.items())]


def plain(text: str) -> str:
    """Text from the web must stay text: Prefab would fill in {{ templates }}, and <!-- can break the page."""
    return text.replace("{{", "{\u200b{").replace("}}", "}\u200b}").replace("<!--", "<\u200b!--")


def short(text: str, n: int) -> str:
    return text if len(text) <= n else text[: n - 1].rstrip() + "…"


def site(url: str) -> str:
    return (urlsplit(url).hostname or "local file").removeprefix("www.")


def day(iso: str) -> str:
    return datetime.fromisoformat(iso).strftime("%d %b %Y")


def _sides(d: Debate) -> None:
    """Everyone in the debate, in three columns: for, it depends, against."""
    voices = [(d.page_side, d.page_title, d.page_url, d.page_position, True)]
    voices += [(s.side, s.title, s.url, s.position, False) for s in d.sources]
    with Grid(columns={"default": 1, "md": 3}, gap=4):
        for side in SIDES:
            here = [v for v in voices if v[0] == side]
            with Column(gap=3, css_class=f"side-{side}"):
                H3(f"{SIDE_NAMES[side]} ({len(here)})")
                if not here:
                    Muted("Nobody in this debate.")
                for _, title, url, position, own in here:
                    with Card(css_class="border-2 border-primary" if own else ""):
                        with CardContent(css_class="p-4"):
                            with Column(gap=2):
                                if own:
                                    with Row():
                                        Badge("Your article")
                                Text(plain(position))
                                if url.startswith(("http://", "https://")):
                                    Link(plain(short(title, 90)), href=plain(url), target="_blank")
                                else:
                                    Text(plain(short(title, 90)), bold=True)
                                Muted(plain(site(url)))


def _arguments(d: Debate) -> None:
    """One row per argument of the article; it opens to what every source replies."""
    with Accordion(multiple=True, collapsible=True, default_open_items=0):
        for n, argument in enumerate(d.arguments, 1):
            replies = sorted(((s, r) for s in d.sources for r in s.replies if r.argument == n), key=lambda x: STANCES.index(x[1].stance), reverse=True)
            count = Counter(r.stance for _, r in replies)
            tally = ", ".join(f"{count[k]} {TALLY[k][count[k] > 1]}" for k in STANCES if count[k]) or "nobody replies"
            with AccordionItem(plain(f"{n}. {argument}  ({tally})"), value=str(n)):
                with Column(gap=5, css_class="py-2"):
                    if not replies:
                        Muted("None of the sources speaks to this argument.")
                    for s, r in replies:
                        with Column(gap=2):
                            with Row(gap=2, align="center", css_class="flex-wrap"):
                                Badge(STANCE_NAMES[r.stance], variant=BADGES[r.stance])
                                Link(plain(f"{short(s.title, 80)} ({site(s.url)})"), href=plain(s.url), target="_blank")
                            Text(plain(r.reason))
                            BlockQuote(plain(f"“{r.quote}”"))


def _table(d: Debate) -> None:
    with Table():
        with TableHeader():
            with TableRow():
                TableHead("Your article says")
                for s in d.sources:
                    TableHead(plain(site(s.url)))
        with TableBody():
            for n, argument in enumerate(d.arguments, 1):
                with TableRow():
                    TableCell(plain(f"{n}. {argument}"), css_class="whitespace-normal min-w-64")
                    for s in d.sources:
                        reply = next((r for r in s.replies if r.argument == n), None)
                        with TableCell():
                            if reply:
                                Badge(STANCE_NAMES[reply.stance], variant=BADGES[reply.stance])
                            else:
                                Muted("Doesn't say")


def debate(d: Debate, link) -> PrefabApp:
    """One debate. `link(id)` is the address of a debate's page, `link()` of the list."""
    with PrefabApp(title=plain(d.question), css=CSS) as app:
        with Column(gap=8, css_class="p-6 max-w-6xl mx-auto"):
            with Column(gap=1):
                H2(plain(d.question))
                Muted(plain(f"Your article against {len(d.sources)} other source{'s' * (len(d.sources) != 1)} · {d.id} · updated {day(d.updated)}"))
                Link("All debates", href=link())
            _sides(d)
            with Tabs(value="arguments", variant="line"):
                with Tab("Argument by argument", value="arguments"):
                    _arguments(d)
                with Tab("Side by side", value="table"):
                    _table(d)
            with Grid(columns={"default": 1, "md": 3}, gap=4):
                for title, text in (("What they agree on", d.common_ground), ("Still disputed", d.still_disputed), ("What your article leaves out", d.left_out)):
                    with Card():
                        with CardHeader():
                            CardTitle(title)
                        with CardContent():
                            Text(plain(text))
            Muted("Every quote was found on its source's page when it was saved. The sides and summaries are the AI's reading.")
    return app


def overview(debates: list[Debate], link) -> PrefabApp:
    with PrefabApp(title="Your debates", css=CSS) as app:
        with Column(gap=6, css_class="p-6 max-w-6xl mx-auto"):
            with Column(gap=1):
                H2("Your debates")
                Muted("Articles you read, set against other sources.")
            if not debates:
                with Alert(icon="info"):
                    AlertTitle("No debates yet")
                    AlertDescription("Open an article, go to Ask in EasyDigest and click Show me the debate.")
                return app
            with Grid(columns={"default": 1, "md": 2}, gap=4):
                for d in debates:
                    count = Counter([d.page_side, *(s.side for s in d.sources)])
                    with Card():
                        with CardHeader():
                            CardTitle(plain(d.question))
                            Muted(plain(f"{short(d.page_title, 80)} · {site(d.page_url)}"))
                        with CardContent():
                            with Column(gap=3):
                                with Row(gap=2, css_class="flex-wrap"):
                                    for side in SIDES:
                                        if count[side]:
                                            Badge(f"{count[side]} {SIDE_NAMES[side].lower()}", variant=BADGES[side])
                                with Row(gap=3, align="center"):
                                    Link("Open the debate", href=link(d.id))
                                    Muted(f"{d.id} · {day(d.updated)}")
    return app
