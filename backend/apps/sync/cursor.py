import uuid
from dataclasses import dataclass
from typing import Self

PATTERN = r"^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.[0-9]{1,16}\.[0-9]{1,16}$"


@dataclass(frozen=True)
class Cursor:
    """Where a device stopped reading. The app stores it as text and does not look inside."""

    epoch: uuid.UUID
    seq: int
    # What had been purged when this reading began. A device reading everything from the start
    # misses nothing by not seeing tombstones that were already gone.
    floor: int

    @classmethod
    def parse(cls, text: str) -> Self:
        epoch, seq, floor = text.split(".")
        return cls(uuid.UUID(epoch), int(seq), int(floor))

    def __str__(self) -> str:
        return f"{self.epoch}.{self.seq}.{self.floor}"
