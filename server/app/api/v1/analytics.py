from datetime import date
from typing import Any, Dict, Literal, Optional
from fastapi import APIRouter, Depends, Query
from pymysql.connections import Connection

from app.api.deps import get_current_user, get_db
from app.repositories.analytics_repo import AnalyticsRepository
from app.schemas.analytics_schema import (
    CategoryBreakdownResponse,
    SpendingTrendsResponse,
    SummaryResponse,
)
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/analytics", tags=["Analytics"])


def get_analytics_service(db: Connection = Depends(get_db)) -> AnalyticsService:
    return AnalyticsService(AnalyticsRepository(db))


@router.get("/summary", response_model=SummaryResponse)
def get_financial_summary(
    period: Literal["day", "month", "year"] = Query(
        "month", description="Kỳ thống kê mặc định khi không truyền start_date/end_date"
    ),
    start_date: Optional[date] = Query(None, description="Ngày bắt đầu (YYYY-MM-DD)"),
    end_date: Optional[date] = Query(None, description="Ngày kết thúc (YYYY-MM-DD)"),
    current_user: Dict[str, Any] = Depends(get_current_user),
    service: AnalyticsService = Depends(get_analytics_service),
):
    """Thống kê tổng thu, tổng chi, số dư ròng và tỷ lệ tiết kiệm theo ngày/tháng/năm."""
    return service.get_summary(
        user_id=current_user["id"],
        period=period,
        start_date=start_date,
        end_date=end_date,
    )


@router.get("/category-breakdown", response_model=CategoryBreakdownResponse)
def get_category_breakdown(
    tx_type: Literal["EXPENSE", "INCOME"] = Query(
        "EXPENSE", alias="type", description="Loại giao dịch: EXPENSE hoặc INCOME"
    ),
    start_date: Optional[date] = Query(None, description="Ngày bắt đầu (YYYY-MM-DD)"),
    end_date: Optional[date] = Query(None, description="Ngày kết thúc (YYYY-MM-DD)"),
    current_user: Dict[str, Any] = Depends(get_current_user),
    service: AnalyticsService = Depends(get_analytics_service),
):
    """Phân tích cơ cấu chi tiêu/thu nhập theo từng danh mục (% tỷ trọng cho Pie Chart)."""
    return service.get_category_breakdown(
        user_id=current_user["id"],
        tx_type=tx_type,
        start_date=start_date,
        end_date=end_date,
    )


@router.get("/spending-trends", response_model=SpendingTrendsResponse)
def get_spending_trends(
    granularity: Literal["day", "month", "year"] = Query(
        "month", description="Độ chi tiết trục thời gian: day, month, year"
    ),
    start_date: Optional[date] = Query(None, description="Ngày bắt đầu (YYYY-MM-DD)"),
    end_date: Optional[date] = Query(None, description="Ngày kết thúc (YYYY-MM-DD)"),
    current_user: Dict[str, Any] = Depends(get_current_user),
    service: AnalyticsService = Depends(get_analytics_service),
):
    """Phân tích xu hướng biến động thu/chi theo thời gian (chuỗi thời gian cho Line Chart)."""
    return service.get_spending_trends(
        user_id=current_user["id"],
        granularity=granularity,
        start_date=start_date,
        end_date=end_date,
    )