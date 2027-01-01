"""What to check for each type of asset. Keep in step with frontend/src/features/field-update/mock.ts."""

from app.core.schemas import AssetType

CHECKLISTS: dict[AssetType, list[str]] = {
    "road": ["Potholes checked", "Edges and shoulders checked", "Side drains clear", "Signs visible"],
    "tank": ["Columns checked for cracks", "No leaks seen", "Ladder and railing safe", "Lid closed"],
    "drain": ["Water flows freely", "Silt level checked", "Cover slabs in place", "No wall collapse"],
    "building": ["Roof checked for leaks", "Walls checked for cracks", "Toilets working", "Wiring looks safe"],
    "pond": ["Raised edge intact", "Inlet and outlet clear", "Water level noted", "Warning sign in place"],
    "streetlight": ["Lamp works", "Pole is upright", "No exposed wires", "Timer or sensor works"],
}
