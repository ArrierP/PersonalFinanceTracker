from datetime import date
from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class SummaryResponse(BaseModel):
    period: Literal["day", "month", "year", "custom"]
    start_date: date
    end_date: date
    total_income: float = Field(0.0, description="Tổng thu nhập trong kỳ")
    total_expense: float = Field(0.0, description="Tổng chi tiêu trong kỳ")
    net_balance: float = Field(0.0, description="Số dư ròng (Tổng thu - Tổng chi)")
    savings_rate: float = Field(0.0, description="Tỷ lệ tiết kiệm (%)")
    transaction_count: int = Field(0, description="Tổng số giao dịch trong kỳ")


class CategoryBreakdownItem(BaseModel):
    category_id: Optional[int] = None
    category_name: str
    total_amount: float
    percentage: float = Field(..., description="Tỷ trọng (%) dùng vẽ Pie Chart")
    transaction_count: int


class CategoryBreakdownResponse(BaseModel):
    type: Literal["expense", "income"]
    start_date: date
    end_date: date
    total_amount: float
    items: List[CategoryBreakdownItem]


class SpendingTrendPoint(BaseModel):
    period_label: str = Field(..., description="Nhãn thời gian (YYYY-MM-DD / YYYY-MM / YYYY)")
    total_income: float
    total_expense: float
    net_balance: float


class SpendingTrendsResponse(BaseModel):
    granularity: Literal["day", "month", "year"]
    start_date: date
    end_date: date
    average_expense: float = Field(0.0, description="Chi tiêu trung bình mỗi mốc thời gian")
    peak_period: Optional[str] = Field(None, description="Mốc thời gian có chi tiêu cao nhất")
    change_percent: Optional[float] = Field(
        None, description="Biến động chi tiêu (%) kỳ gần nhất so với kỳ liền trước"
    )
    points: List[SpendingTrendPoint]