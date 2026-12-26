"""Starts the API and loads every feature router automatically."""

from importlib import import_module
from pkgutil import iter_modules

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import features
from app.core.config import settings

app = FastAPI(title="Panchayat Infrastructure Digital Twin", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# features/asset_map/router.py is served at /api/asset-map. There is no list to edit.
for module in iter_modules(features.__path__):
    if module.ispkg:
        name = module.name.replace("_", "-")
        router = import_module(f"app.features.{module.name}.router").router
        app.include_router(router, prefix=f"/api/{name}", tags=[name])


@app.get("/api/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}
