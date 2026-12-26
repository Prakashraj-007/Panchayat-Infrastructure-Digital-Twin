from app.core.sample import sample_asset
from app.features.road_segments.schemas import RoadSegment, SegmentedRoad


def list_roads() -> list[SegmentedRoad]:
    road = sample_asset("KK-RJ-RD-01")
    return [
        SegmentedRoad(
            asset_id=road.id, name=road.name, panchayat=road.panchayat,
            segments=[
                RoadSegment(id=f"{road.id}-S1", from_m=0, to_m=320, condition="good", finding="No defects noted",
                            line=[(77.36691, 8.13346), (77.36766, 8.13446), (77.36906, 8.13548)]),
                RoadSegment(id=f"{road.id}-S2", from_m=320, to_m=1070, condition="poor", finding="Several potholes",
                            line=[(77.36906, 8.13548), (77.37135, 8.1367), (77.37455, 8.1384)]),
            ],
        ),
    ]
