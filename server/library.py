"""The research library: findings in one JSON file on this computer.

Knows nothing about MCP or models. Every change reads the file, checks it and replaces it
in one move, so a crash can't leave half a file. A damaged file is never overwritten.
"""

import json
import os
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints, ValidationError

Verdict = Literal["supported", "disputed", "unclear", "unchecked"]
VERDICTS: tuple[Verdict, ...] = ("supported", "disputed", "unclear", "unchecked")


def _web_url(url: str) -> str:
    if not url.lower().startswith(("http://", "https://")) or any(c.isspace() for c in url):
        raise ValueError("must be a full URL that starts with https:// or http://")
    return url


def _text(low: int, high: int):
    return StringConstraints(strip_whitespace=True, min_length=low, max_length=high)


WebUrl = Annotated[str, _text(8, 2000), AfterValidator(_web_url)]
# The page being read may also be a local PDF (file:///...).
PageUrl = Annotated[str, _text(1, 2000)]
Title = Annotated[str, _text(1, 300)]
Claim = Annotated[str, _text(5, 500)]
Evidence = Annotated[str, _text(5, 2000)]


class Source(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: Title
    url: WebUrl


class NewFinding(BaseModel):
    """One claim and what was found out about it."""

    model_config = ConfigDict(extra="forbid")
    claim: Annotated[Claim, Field(description="The claim in one sentence, 5-500 characters.")]
    verdict: Annotated[
        Verdict,
        Field(description="supported or disputed (both need at least one source), unclear (checked, sources don't settle it) or unchecked (a plain note)."),
    ]
    evidence: Annotated[Evidence, Field(description="Why this verdict: what the sources say, 1-4 sentences.")]
    sources: Annotated[list[Source], Field(max_length=8, description="Web pages that back the verdict. Empty for a plain note.")] = []


class Finding(NewFinding):
    id: str
    page_title: str
    page_url: str
    created: str
    updated: str


class Library(BaseModel):
    next_id: int = 1
    findings: list[Finding] = []


class LibraryError(Exception):
    """Something the caller can act on; the message says what to do next."""


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _same(claim: str) -> str:
    """Two claims are the same if only case, spacing or the final full stop differ."""
    return " ".join(claim.casefold().split()).rstrip(".")


def _check(f: NewFinding) -> None:
    if f.verdict in ("supported", "disputed") and not f.sources:
        raise LibraryError(
            f'Nothing was saved: "{f.claim[:80]}" is marked {f.verdict} but has no source. Add at least one source, or use the verdict unclear or unchecked.'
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
        temp = self.path.with_suffix(".tmp")
        try:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            temp.write_text(json.dumps(lib.model_dump(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            os.replace(temp, self.path)
        except OSError as e:
            raise LibraryError(f"The library file {self.path} can't be written ({e.strerror}). Nothing was changed. Tell the user.") from e

    @staticmethod
    def _find(lib: Library, finding_id: str) -> Finding:
        for f in lib.findings:
            if f.id == finding_id:
                return f
        raise LibraryError(f"There is no finding {finding_id}. Call list_findings to see the valid ids.")

    # ---------- create, read, update, delete ----------

    def add(self, page_title: str, page_url: str, new: list[NewFinding]) -> tuple[list[Finding], list[Finding]]:
        """Saves all or none. Returns what was saved, and what the library already had."""
        for f in new:
            _check(f)
        with self._lock:
            lib = self.load()
            known = {(f.page_url, _same(f.claim)): f for f in lib.findings}
            saved: list[Finding] = []
            already: list[Finding] = []
            for f in new:
                key = (page_url, _same(f.claim))
                if key in known:
                    already.append(known[key])
                    continue
                now = _now()
                finding = Finding(**f.model_dump(), id=f"F-{lib.next_id}", page_title=page_title, page_url=page_url, created=now, updated=now)
                lib.next_id += 1  # ids are never used twice, even after a delete
                lib.findings.append(finding)
                known[key] = finding
                saved.append(finding)
            if saved:
                self._write(lib)
        return saved, already

    def search(self, query: str = "", verdict: Verdict | None = None, page_url: str | None = None) -> list[Finding]:
        """Newest first. Every word of the query must appear."""
        words = query.casefold().split()
        hits = [
            f
            for f in self.load().findings
            if (verdict is None or f.verdict == verdict)
            and (not page_url or f.page_url == page_url)
            and all(w in f"{f.claim} {f.evidence} {f.page_title}".casefold() for w in words)
        ]
        return hits[::-1]

    def get(self, finding_id: str) -> Finding:
        return self._find(self.load(), finding_id)

    def update(self, finding_id: str, changes: dict) -> Finding:
        if not changes:
            raise LibraryError("Nothing to change. Pass at least one of claim, verdict, evidence or sources.")
        with self._lock:
            lib = self.load()
            old = self._find(lib, finding_id)
            new = Finding.model_validate({**old.model_dump(), **changes, "updated": _now()})
            _check(new)
            if any(f is not old and f.page_url == old.page_url and _same(f.claim) == _same(new.claim) for f in lib.findings):
                raise LibraryError("Another finding from this page already makes that claim. Update or delete that one instead.")
            lib.findings[lib.findings.index(old)] = new
            self._write(lib)
        return new

    def delete(self, finding_id: str) -> Finding:
        with self._lock:
            lib = self.load()
            old = self._find(lib, finding_id)
            lib.findings.remove(old)
            self._write(lib)
        return old
