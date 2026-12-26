from app.features.auth.schemas import RoleOption


def list_roles() -> list[RoleOption]:
    return [
        RoleOption(role="district", summary="See every block, spending and the repair ranking."),
        RoleOption(role="block", summary="Follow the panchayats in one block and review evidence."),
        RoleOption(role="panchayat", summary="Manage one panchayat's assets, works and warranties."),
        RoleOption(role="field", summary="Visit nearby assets, take photos and fill checklists."),
    ]
