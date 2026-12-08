from typing import Literal, Optional
from pydantic import BaseModel, Field

class BudgetCreate(BaseModel):
    category_id: Optional[int] = None
    amount_limit: float = Field(..., gt=0, description="Hạn mức ngân sách")
    month: int = Field(..., ge=1, le=12, description="Tháng áp dụng ngân sách")
    year: int = Field(..., ge=2000, le=2100, description="Năm áp dụng ngân sách")

class BudgetUpdate(BaseModel):
    category_id: Optional[int] = None
    amount_limit: Optional[float] = Field(default=None, gt=0)
    month: Optional[int] = Field(default=None, ge=1, le=12)
    year: Optional[int] = Field(default=None, ge=2000, le=2100)

class BudgetResponse(BaseModel):
    id: int
    user_id: int
    category_id: Optional[int]
    amount_limit: float
    month: int
    year: int

class BudgetProgressResponse(BaseModel):
    budget_id: int
    category_id: Optional[int]
    month: int
    year: int
    amount_limit: float
    spent: float
    remaining: float
    percent_used: float
    status: Literal["OK", "WARNING", "EXCEEDED"]
    message: str
