"""The sizes recorded when an asset is added. The passport shows them and the 3D map draws with them."""

import re
from typing import NamedTuple

from app.core.schemas import AssetType


class Size(NamedTuple):
    label: str  # the name kept in the asset's `specs`
    unit: str
    low: float
    high: float


# The keys are also the headings in the CSV file. Keep them the same as `sizeFields` in the frontend.
SIZES: dict[AssetType, dict[str, Size]] = {
    "tank": {"height_m": Size("Height", "m", 1, 60), "capacity_litres": Size("Capacity", "litres", 500, 5_000_000)},
    "building": {"floors": Size("Floors", "", 1, 20), "floor_area_sq_m": Size("Floor area", "sq m", 4, 50_000)},
    "pond": {"surface_area_sq_m": Size("Surface area", "sq m", 10, 5_000_000)},
    "streetlight": {"height_m": Size("Height", "m", 2, 40)},
    "road": {"width_m": Size("Width", "m", 1, 40)},
    "drain": {"width_m": Size("Width", "m", 0.1, 20), "depth_m": Size("Depth", "m", 0.1, 10)},
}
HEADINGS = list(dict.fromkeys(key for sizes in SIZES.values() for key in sizes))


def _indian(value: float) -> str:
    """100000 becomes 1,00,000."""
    whole, _, part = f"{value:.2f}".rstrip("0").rstrip(".").partition(".")
    return re.sub(r"(\d)(?=(\d\d)+\d$)", r"\1,", whole) + (f".{part}" if part else "")


def to_specs(kind: AssetType, sizes: dict[str, float]) -> tuple[dict[str, str], list[str]]:
    """The sizes as text for `specs`, and what is wrong with them."""
    specs, problems = {}, []
    for key, value in sizes.items():
        size = SIZES[kind].get(key)
        if size is None:
            problems.append(f"A {kind} has no {key}.")
        elif not size.low <= value <= size.high:
            unit = f" {size.unit}" if size.unit else ""
            problems.append(f"{size.label} must be from {_indian(size.low)} to {_indian(size.high)}{unit}.")
        elif key == "floors" and value != int(value):
            problems.append("Floors must be a whole number.")
        else:
            specs[size.label] = f"{_indian(value)} {size.unit}".strip()
    return specs, problems
