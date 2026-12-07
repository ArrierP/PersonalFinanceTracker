from typing import Literal, Optional
from pydantic import BaseModel, Field

CategoryType = Literal["INCOME", "EXPENSE"]


class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    type: CategoryType
    icon: Optional[str] = Field(default="tag", max_length=100)


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    type: Optional[CategoryType] = None
    icon: Optional[str] = Field(default=None, max_length=100)


class CategoryResponse(BaseModel):
    id: int
    user_id: Optional[int]
    name: str
    type: CategoryType
    icon: Optional[str]
    is_default: bool = False