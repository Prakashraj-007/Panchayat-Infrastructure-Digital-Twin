def position(geojson: dict) -> tuple[float, float]:
    """One point (lng, lat) to show for a point, line or area."""
    points = geojson["coordinates"]
    if geojson["type"] == "Point":
        return points[0], points[1]
    while isinstance(points[0][0], list):
        points = points[0]
    lng, lat = points[len(points) // 2][:2]
    return lng, lat
