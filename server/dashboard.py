"""The research dashboard, written in Python with Prefab (https://prefab.prefect.io)."""

from collections import Counter
from datetime import datetime
from urllib.parse import urlencode, urlsplit

from prefab_ui.app import PrefabApp
from prefab_ui.components import (
    H2, Alert, AlertDescription, AlertTitle, Badge, Card, CardContent, CardHeader, CardTitle, Column,
    DataTable, DataTableColumn, ExpandableRow, Grid, Link, Metric, Muted, Progress, Row, Tab, Tabs, Text,
)
from prefab_ui.components.base import defer
from prefab_ui.components.charts import BarChart, ChartSeries, PieChart

from library import VERDICTS, Finding

COLORS = {"supported": "#1baf7a", "disputed": "#e34948", "unclear": "#eda100", "unchecked": "#8a8f98"}
BADGES = {"supported": "success", "disputed": "destructive", "unclear": "warning", "unchecked": "secondary"}


def plain(text: str) -> str:
    """Text from the web must stay text: Prefab would fill in {{ templates }}, and <!-- can break the page."""
    return text.replace("{{", "{\u200b{").replace("}}", "}\u200b}").replace("<!--", "<\u200b!--")


def short(text: str, n: int) -> str:
    return text if len(text) <= n else text[: n - 1].rstrip() + "…"


def site(url: str) -> str:
    return urlsplit(url).hostname or "local file"


def day(iso: str) -> str:
    return datetime.fromisoformat(iso).strftime("%d %b %Y")


def _detail(f: Finding) -> Column:
    """What a table row opens to."""
    # defer: a row's detail belongs to its row, not to the page around the table.
    with defer(), Column(gap=3, css_class="p-4 whitespace-normal") as box:
        Text(plain(f.claim), bold=True)
        Text(plain(f.evidence))
        if f.sources:
            Muted("Sources")
            for s in f.sources:
                Link(plain(f"{s.title} ({site(s.url)})"), href=plain(s.url), target="_blank")
        with Row(gap=2, align="center"):
            Badge(f.verdict, variant=BADGES[f.verdict])
            Muted(plain(f"{f.id} · from “{f.page_title}” · updated {day(f.updated)}"))
    return box


def _table(findings: list[Finding]) -> None:
    if not findings:
        Muted("Nothing here yet.")
        return
    rows = []
    for f in findings:
        data = {
            "id": f.id,
            "claim": plain(short(f.claim, 110)),
            "verdict": f.verdict,
            "page": plain(short(f.page_title, 60)),
            "sources": len(f.sources),
            "updated": f.updated[:10],
        }
        rows.append(ExpandableRow(data, detail=_detail(f)))
    DataTable(
        columns=[
            DataTableColumn(key="id", header="ID", sortable=True, width="70px"),
            DataTableColumn(key="claim", header="Claim", sortable=True, min_width="280px", cell_class="whitespace-normal"),
            DataTableColumn(key="verdict", header="Verdict", sortable=True),
            DataTableColumn(key="page", header="Page", sortable=True, cell_class="whitespace-normal"),
            DataTableColumn(key="sources", header="Sources", sortable=True, align="right"),
            DataTableColumn(key="updated", header="Updated", sortable=True),
        ],
        rows=rows,
        search=True,
        search_placeholder="Search claims, pages and verdicts",
        paginated=len(rows) > 10,
        page_size=10,
        expand_label="{{ id }}",
    )


def _pages(findings: list[Finding], link) -> None:
    """One card per page: how its claims held up."""
    pages: dict[str, list[Finding]] = {}
    for f in findings:
        pages.setdefault(f.page_url, []).append(f)
    with Grid(min_column_width="280px", gap=4):
        for url, items in pages.items():
            count = Counter(f.verdict for f in items)
            checked = len(items) - count["unchecked"]
            with Card():
                with CardHeader():
                    CardTitle(plain(items[0].page_title))
                    Muted(plain(site(url)))
                with CardContent():
                    with Column(gap=3):
                        Text(f"{count['supported']} of {checked} checked claims supported" if checked else "No claims checked yet")
                        Progress(value=round(100 * count["supported"] / checked) if checked else 0)
                        with Row(gap=2, css_class="flex-wrap"):
                            for v in VERDICTS:
                                if count[v]:
                                    Badge(f"{count[v]} {v}", variant=BADGES[v])
                        if link:
                            Link("Show only this page", href=link(url))


def _sources(findings: list[Finding]) -> None:
    used: dict[str, dict] = {}
    for f in findings:
        for s in f.sources:
            row = used.setdefault(s.url, {"title": plain(s.title), "site": plain(site(s.url)), "claims": 0, "ids": []})
            row["claims"] += 1
            row["ids"].append(f.id)
    if not used:
        Muted("No web sources yet.")
        return
    rows = []
    for url, row in used.items():
        with defer(), Column(gap=2, css_class="p-4 whitespace-normal") as detail:
            Link(plain(url), href=plain(url), target="_blank", css_class="break-all")
            Muted("Used by " + ", ".join(row["ids"]))
        rows.append(ExpandableRow({k: row[k] for k in ("title", "site", "claims")}, detail=detail))
    DataTable(
        columns=[
            DataTableColumn(key="title", header="Source", sortable=True, cell_class="whitespace-normal"),
            DataTableColumn(key="site", header="Site", sortable=True),
            DataTableColumn(key="claims", header="Claims", sortable=True, align="right"),
        ],
        rows=rows,
        search=True,
        paginated=len(rows) > 10,
        page_size=10,
        expand_label="{{ title }}",
    )


def build(findings: list[Finding], title: str = "Research library", page_url: str | None = None, base: str | None = None) -> PrefabApp:
    """The dashboard of these findings. `base` is its own address, for links to one page or all."""
    link = (lambda url: f"{base}&{urlencode({'page': url})}") if base else None
    count = Counter(f.verdict for f in findings)
    checked = len(findings) - count["unchecked"]
    shown = [v for v in VERDICTS if count[v]]
    # The donut takes the theme's chart colors in order.
    colors = "".join(f"--chart-{i}: {COLORS[v]};" for i, v in enumerate(shown, 1))
    css = [f":root, .dark {{ {colors} }} body {{ overflow-wrap: anywhere }}"]
    with PrefabApp(title=plain(title), css=css) as app:
        with Column(gap=6, css_class="p-6 max-w-6xl mx-auto"):
            with Column(gap=1):
                H2(plain(title))
                if page_url and findings:
                    Muted(plain(f"Only findings from “{findings[0].page_title}”"))
                else:
                    Muted("Every claim EasyDigest checked for you, and how it held up.")
                if page_url and base:
                    Link("Show all pages", href=base)
            if not findings:
                with Alert(icon="info"):
                    AlertTitle("No findings yet")
                    AlertDescription('In EasyDigest, ask: "Check the main claims on this page and save the findings to my library."')
                return app
            with Grid(columns={"default": 2, "md": 4}, gap=4):
                for label, value, note in (
                    ("Findings", len(findings), f"from {len({f.page_url for f in findings})} page(s)"),
                    ("Supported", count["supported"], f"{round(100 * count['supported'] / checked)}% of checked" if checked else "none checked yet"),
                    ("Disputed", count["disputed"], "sources disagree"),
                    ("Web sources", len({s.url for f in findings for s in f.sources}), "used as evidence"),
                ):
                    with Card():
                        with CardContent(css_class="p-4"):
                            Metric(label=label, value=value, description=note)
            pages = Counter(f.page_url for f in findings).most_common(8)
            titles = {f.page_url: f.page_title for f in findings}
            with Grid(columns={"default": 1, "md": 2}, gap=4):
                with Card():
                    with CardHeader():
                        CardTitle("How the claims held up")
                    with CardContent():
                        PieChart(
                            data=[{"verdict": v, "findings": count[v]} for v in shown],
                            data_key="findings", name_key="verdict", inner_radius=55, show_legend=True, height=240, animate=False,
                        )
                with Card():
                    with CardHeader():
                        CardTitle("By page")
                    with CardContent():
                        BarChart(
                            data=[{"page": plain(short(titles[u], 22)), **{v: sum(f.page_url == u and f.verdict == v for f in findings) for v in shown}} for u, _ in pages],
                            series=[ChartSeries(data_key=v, label=v.capitalize(), color=COLORS[v]) for v in shown],
                            x_axis="page", stacked=True, show_legend=True, height=240, animate=False,
                        )
            with Tabs(value="findings", variant="line"):
                with Tab(f"All findings ({len(findings)})", value="findings"):
                    _table(findings)
                for v in shown:
                    with Tab(f"{v.capitalize()} ({count[v]})", value=v):
                        _table([f for f in findings if f.verdict == v])
                with Tab("Compare pages", value="pages"):
                    _pages(findings, link)
                with Tab("Sources", value="sources"):
                    _sources(findings)
    return app
