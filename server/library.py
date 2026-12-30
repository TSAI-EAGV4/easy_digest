"""The debate library: saved debates in one JSON file on this computer.

A debate sets the article the user is reading against other sources: one question, the
article's arguments, and what every source replies to them.

Knows nothing about MCP or models. Every change reads the file, checks it and replaces it
in one move, so a crash can't leave half a file. A damaged file is never overwritten.
"""

import json
import os
import threading
from contextlib import contextmanager
from contextvars import ContextVar
from datetime import datetime, timezone
from pathlib import Path
from typing import Annotated, Any, Literal
from urllib.parse import urlsplit

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field, StringConstraints, ValidationError, model_validator

# Older debates say for, mixed and against.
Side = Annotated[Literal["yes", "depends", "no"], BeforeValidator(lambda s: {"for": "yes", "mixed": "depends", "against": "no"}.get(s, s) if isinstance(s, str) else s)]
SIDES: tuple[str, ...] = ("yes", "depends", "no")
Stance = Literal["agrees", "partly", "disagrees"]
STANCES: tuple[Stance, ...] = ("agrees", "partly", "disagrees")


def _web_url(url: str) -> str:
    if not url.lower().startswith(("http://", "https://")) or any(c.isspace() for c in url):
        raise ValueError("must be a full URL that starts with https:// or http://")
    return url


def site(url: str) -> str:
    return (urlsplit(url).hostname or "local file").removeprefix("www.")


def _text(low: int, high: int):
    return StringConstraints(strip_whitespace=True, min_length=low, max_length=high)


WebUrl = Annotated[str, _text(8, 2000), AfterValidator(_web_url)]
# The page being read may also be a local PDF (file:///...).
PageUrl = Annotated[str, _text(1, 2000)]
Title = Annotated[str, _text(1, 300)]
Question = Annotated[str, _text(8, 200)]
Point = Annotated[str, _text(5, 400)]
Note = Annotated[str, _text(3, 800)]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Reply(Strict):
    """What a source says about one of the article's arguments."""

    argument: Annotated[int, Field(ge=1, le=5, description="Number of the article's argument, starting at 1.")]
    stance: Stance
    reason: Annotated[Point, Field(description="Why, in one everyday sentence of at most 20 words.")]
    quote: Annotated[str, _text(15, 400), Field(description="A short passage copied exactly from the source's text as read_url returned it. The server checks it.")]


class Source(Strict):
    """Another voice in the debate."""

    name: Annotated[str, _text(1, 60), Field(description='Who is speaking, in 1-4 words: the author or publication, e.g. "Kent Beck" or "Harvard Business Review".')]
    title: Title
    url: Annotated[WebUrl, Field(description="A page you read with read_url.")]
    side: Annotated[Side, Field(description="This source's answer to the exact question: yes, no or depends.")]
    position: Annotated[Point, Field(description="Why it answers that, in one everyday sentence of at most 20 words.")]
    replies: Annotated[list[Reply], Field(min_length=1, max_length=5, description="Only the arguments this source really speaks to.")]

    @model_validator(mode="before")
    @classmethod
    def _name(cls, data: Any) -> Any:
        """Debates saved before sources had a name get the name of the site."""
        return {"name": site(str(data.get("url", "")))[:60], **data} if isinstance(data, dict) else data


class NewDebate(Strict):
    question: Question
    page_title: Title
    page_url: PageUrl
    page_side: Side
    page_position: Point
    arguments: Annotated[list[Point], Field(min_length=1, max_length=5)]
    sources: Annotated[list[Source], Field(min_length=1, max_length=8)]
    common_ground: Note
    still_disputed: Note
    left_out: Note


class Debate(NewDebate):
    id: str
    created: str
    updated: str


class Library(BaseModel):
    next_id: int = 1
    debates: list[Debate] = []


class LibraryError(Exception):
    """Something the caller can act on; the message says what to do next."""


_preview: ContextVar[bool] = ContextVar("preview", default=False)


@contextmanager
def preview():
    """Inside this block every change is checked and worked out, but not written."""
    token = _preview.set(True)
    try:
        yield
    finally:
        _preview.reset(token)


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def same_page(url: str) -> str:
    """Two addresses are the same page if only the #part or a last slash differ."""
    return url.split("#")[0].rstrip("/")


def same_question(a: str, b: str) -> bool:
    """Capitals and punctuation don't make it another question."""
    return "".join(c for c in a.casefold() if c.isalnum()) == "".join(c for c in b.casefold() if c.isalnum())


def check(d: NewDebate) -> None:
    seen = {same_page(d.page_url)}
    for s in d.sources:
        if same_page(s.url) in seen:
            raise LibraryError(f"{s.url} is in this debate more than once, or is the article itself. Every source must be a different page. Nothing was changed.")
        seen.add(same_page(s.url))
        numbers = [r.argument for r in s.replies]
        if max(numbers) > len(d.arguments) or len(set(numbers)) < len(numbers):
            raise LibraryError(
                f'The replies of "{s.title[:60]}" don\'t fit: the article has {len(d.arguments)} argument(s), and each gets at most one reply per source. Nothing was changed.'
            )


class Store:
    def __init__(self, path: Path):
        self.path = path
        self._lock = threading.Lock()  # one change at a time

    # ---------- the file ----------

    def load(self) -> Library:
        try:
            return Library.model_validate_json(self.path.read_bytes())
        except FileNotFoundError:
            return Library()
        except ValidationError as e:
            raise LibraryError(
                f"The library file {self.path} is damaged, so nothing was read or changed. Do not try again. "
                "Tell the user to repair the file, or to rename it to start an empty library."
            ) from e
        except OSError as e:
            raise LibraryError(f"The library file {self.path} can't be read ({e.strerror}). Do not try again. Tell the user.") from e

    def _write(self, lib: Library) -> None:
        if _preview.get():
            return
        temp = self.path.with_suffix(".tmp")
        try:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            temp.write_text(json.dumps(lib.model_dump(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            os.replace(temp, self.path)
        except OSError as e:
            raise LibraryError(f"The library file {self.path} can't be written ({e.strerror}). Nothing was changed. Tell the user.") from e

    @staticmethod
    def _find(lib: Library, debate_id: str) -> Debate:
        for d in lib.debates:
            if d.id == debate_id:
                return d
        raise LibraryError(f"There is no debate {debate_id}. Call list_debates to see the valid ids.")

    # ---------- create, read, update, delete ----------

    def add(self, new: NewDebate) -> Debate:
        check(new)
        with self._lock:
            lib = self.load()
            for d in lib.debates:
                if same_page(d.page_url) == same_page(new.page_url) and same_question(d.question, new.question):
                    raise LibraryError(
                        f'This page already has a debate on this question, {d.id}: "{d.question}". Nothing was changed. '
                        "Show it with show_debate, or add new sources to it with update_debate."
                    )
            now = _now()
            debate = Debate(**new.model_dump(), id=f"D-{lib.next_id}", created=now, updated=now)
            lib.next_id += 1  # ids are never used twice, even after a delete
            lib.debates.append(debate)
            self._write(lib)
        return debate

    def search(self, query: str = "", page_url: str | None = None) -> list[Debate]:
        """Newest first. Every word of the query must appear."""
        words = query.casefold().split()
        hits = [
            d
            for d in self.load().debates
            if (not page_url or same_page(d.page_url) == same_page(page_url))
            and all(w in f"{d.question} {d.page_title} {' '.join(d.arguments)} {' '.join(s.title for s in d.sources)}".casefold() for w in words)
        ]
        return hits[::-1]

    def get(self, debate_id: str) -> Debate:
        return self._find(self.load(), debate_id)

    def update(self, debate_id: str, add: list[Source], remove: list[str], changes: dict) -> Debate:
        if not (add or remove or changes):
            raise LibraryError("Nothing to change. Pass add_sources, remove_urls or a new text.")
        with self._lock:
            lib = self.load()
            old = self._find(lib, debate_id)
            gone = {same_page(u) for u in remove}
            missing = gone - {same_page(s.url) for s in old.sources}
            if missing:
                raise LibraryError(f"{debate_id} has no source {sorted(missing)[0]}. Nothing was changed. Call get_debate to see its sources.")
            sources = [s for s in old.sources if same_page(s.url) not in gone] + add
            if not 1 <= len(sources) <= 8:
                raise LibraryError(f"A debate has 1 to 8 sources; this would make {len(sources)}. Nothing was changed. Add or remove others in the same call, or use delete_debate.")
            new = Debate.model_validate({**old.model_dump(), "sources": [s.model_dump() for s in sources], **changes, "updated": _now()})
            check(new)
            lib.debates[lib.debates.index(old)] = new
            self._write(lib)
        return new

    def delete(self, debate_id: str) -> Debate:
        with self._lock:
            lib = self.load()
            old = self._find(lib, debate_id)
            lib.debates.remove(old)
            self._write(lib)
        return old
