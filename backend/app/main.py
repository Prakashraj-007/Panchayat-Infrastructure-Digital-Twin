"""Starts the API and loads every feature router automatically."""

from importlib import import_module
from pkgutil import iter_modules

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import features
from app.core.config import settings
from app.core.web import serve_screens

# The live version does not publish the list of API addresses.
docs = {"docs_url": None, "redoc_url": None, "openapi_url": None} if settings.web_dir else {}
app = FastAPI(title="Panchayat Infrastructure Digital Twin", version="0.1.0", **docs)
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


if settings.web_dir:
    serve_screens(app, settings.web_dir)
