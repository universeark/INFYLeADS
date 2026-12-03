import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.database import Base, async_session_factory, engine
from app.core.seed import seed_initial_data


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.validate_startup_security()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    if settings.app_env in ("development", "test"):
        async with async_session_factory() as db:
            await seed_initial_data(db)
    yield


app = FastAPI(
    title="INFYLeAD API",
    version="0.2.0",
    description="Unified Multi-Tenant Lead Intelligence, Enrichment, Outreach & CRM OS",
    lifespan=lifespan,
)


@app.middleware("http")
async def request_id_middleware(request: Request, call_next):
    req_id = request.headers.get("X-Request-Id") or f"req-{uuid.uuid4().hex[:12]}"
    response = await call_next(request)
    response.headers["X-Request-Id"] = req_id
    return response


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, _exc: Exception):
    return JSONResponse(
        status_code=500,
        content={
            "error": {
                "code": "INTERNAL_ERROR",
                "message": "An unexpected internal error occurred.",
                "path": request.url.path,
            }
        },
    )


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Org-Id", "Idempotency-Key", "X-Request-Id"],
)

app.include_router(api_router, prefix="/api/v1")
