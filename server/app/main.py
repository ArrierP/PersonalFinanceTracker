from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.db.pool import close_db_pool, init_db_pool

# Import tất cả router
from app.api.v1 import auth
from app.api.v1 import transactions
from app.api.v1 import categories
from app.api.v1 import budgets
from app.api.v1 import analytics


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db_pool()
    yield
    close_db_pool()


# ✅ TẠO APP TRƯỚC
app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    lifespan=lifespan,
)

# ✅ MIDDLEWARE
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ✅ EXCEPTION HANDLERS
register_exception_handlers(app)

# ✅ ĐĂNG KÝ ROUTER SAU KHI TẠO APP
app.include_router(auth.router,         prefix=settings.API_V1_PREFIX)
app.include_router(transactions.router, prefix=settings.API_V1_PREFIX)
app.include_router(categories.router,   prefix=settings.API_V1_PREFIX)
app.include_router(budgets.router,      prefix=settings.API_V1_PREFIX)
app.include_router(analytics.router,    prefix=settings.API_V1_PREFIX)


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "message": "Backend is running"}