from app.core.errors import not_implemented
from app.core.sample import sample_asset
from app.core.schemas import Saved
from app.features.rain_inspections.schemas import FinishedInspection, RainInspection, RainPlan


def simulate() -> RainPlan:
    """Later: build this from the Open-Meteo forecast and asset risk."""
    return RainPlan(
        rainfall_mm=120, hours=24,
        inspections=[
            RainInspection(asset=sample_asset("KK-RJ-RD-01"), reason="Example: road with a culvert.",
                           checklist=["Standing water marked", "Culverts are clear"]),
        ],
    )


def finish_inspection(inspection: FinishedInspection) -> Saved:
    not_implemented("recording a rain inspection")
