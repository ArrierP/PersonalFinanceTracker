from typing import List, Optional
from fastapi import APIRouter, Depends, Query

from app.api.deps import get_current_user, get_db
from app.schemas.budget_schema import (
    BudgetCreate,
    BudgetProgressResponse,
    BudgetResponse,
    BudgetUpdate,
)
from app.services import budget_service

router = APIRouter(prefix="/budgets", tags=["Budgets"])

@router.get("/", response_model=List[BudgetResponse])
def get_budgets(
    month: Optional[int] = Query(default=None, ge=1, le=12),
    year: Optional[int] = Query(default=None, ge=2000, le=2100),
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    return budget_service.list_budgets(db, current_user, month, year)

@router.post("/", response_model=BudgetResponse, status_code=201)
def create_budget(
    payload: BudgetCreate,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    return budget_service.create_budget(
        db, current_user, payload.category_id, payload.amount_limit, payload.month, payload.year
    )

@router.get("/{budget_id}", response_model=BudgetResponse)
def get_budget(
    budget_id: int,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    return budget_service.get_budget(db, current_user, budget_id)


@router.put("/{budget_id}", response_model=BudgetResponse)
def update_budget(
    budget_id: int,
    payload: BudgetUpdate,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    return budget_service.update_budget(
        db,
        current_user,
        budget_id,
        payload.category_id,
        payload.amount_limit,
        payload.month,
        payload.year,
        category_id_provided="category_id" in payload.model_fields_set,
    )

@router.delete("/{budget_id}")
def delete_budget(
    budget_id: int,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    return budget_service.delete_budget(db, current_user, budget_id)

@router.get("/{budget_id}/progress", response_model=BudgetProgressResponse)
def get_budget_progress(
    budget_id: int,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    return budget_service.get_budget_progress(db, current_user, budget_id)
