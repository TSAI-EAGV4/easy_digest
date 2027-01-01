"""Bounded numeric input for optional performance reporting."""

from typing import Annotated, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, StrictInt, model_validator

Count = Annotated[StrictInt, Field(ge=0, le=1_000)]
Tokens = Annotated[StrictInt, Field(ge=0, le=100_000_000)]
DigestLevel = Annotated[StrictInt, Field(ge=-2, le=2)]
COUNTERS = (
    "views", "reuses", "model_requests", "input_tokens",
    "cached_input_tokens", "cache_write_tokens", "output_tokens",
)


class PerformanceRow(BaseModel):
    model_config = ConfigDict(extra="forbid")

    feature: Literal["digest", "ask", "debate"]
    provider: Literal["openai", "anthropic"]
    level: DigestLevel | None
    views: Count
    reuses: Count
    model_requests: Count
    input_tokens: Tokens
    cached_input_tokens: Tokens
    cache_write_tokens: Tokens
    output_tokens: Tokens

    @model_validator(mode="after")
    def check_counts(self) -> Self:
        if (self.feature == "digest") != (self.level is not None):
            raise ValueError("Only Digest has a zoom level.")
        if self.reuses > self.views:
            raise ValueError("Reuses cannot exceed views.")
        if self.cached_input_tokens + self.cache_write_tokens > self.input_tokens:
            raise ValueError("Cached and written tokens cannot exceed input tokens.")
        return self

    @property
    def dimension(self) -> str:
        key = f"{self.feature}_{self.provider}"
        return key if self.level is None else f"{key}_level_{self.level}"


PerformanceRows = Annotated[list[PerformanceRow], Field(min_length=1, max_length=14)]
