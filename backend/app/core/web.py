"""Serves the finished screens from the same address as the API. Used only by the live version (`WEB_DIR`)."""

from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse


def serve_screens(app: FastAPI, folder: str) -> None:
    root = Path(folder).resolve()
    if not (root / "index.html").is_file():
        raise RuntimeError(f"WEB_DIR has no finished screens: {root}. Run `npm run build` in frontend/ first.")
    app.add_middleware(GZipMiddleware, minimum_size=1000)

    @app.middleware("http")
    async def safer(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-Robots-Tag"] = "noindex"  # a staff tool, so search engines leave it out
        return response

    # Added last, so every API address is tried first.
    @app.api_route("/{path:path}", methods=["GET", "HEAD"], include_in_schema=False)
    def screen(path: str) -> FileResponse:
        if path == "api" or path.startswith("api/"):
            raise HTTPException(404, "Not found")
        file = (root / path).resolve()
        if path and file.is_relative_to(root) and file.is_file():
            # Files in assets/ get a new name when they change. The others must be checked each time.
            keep = "public, max-age=31536000, immutable" if path.startswith("assets/") else "no-cache"
            return FileResponse(file, headers={"Cache-Control": keep})
        if path.startswith("assets/"):
            raise HTTPException(404, "Not found")
        return FileResponse(root / "index.html", headers={"Cache-Control": "no-cache"})
