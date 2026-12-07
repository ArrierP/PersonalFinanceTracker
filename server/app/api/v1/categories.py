from typing import List, Optional
from fastapi import APIRouter, Depends, Query

from app.api.deps import get_current_user, get_db  # đổi tên hàm cho khớp deps.py của bạn
from app.schemas.category_schema import CategoryCreate, CategoryResponse, CategoryType, CategoryUpdate
from app.services import category_service

router = APIRouter(prefix="/api/v1/categories", tags=["Categories"])


@router.get("/", response_model=List[CategoryResponse])
def get_categories(
    type: Optional[CategoryType] = Query(default=None),
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    return category_service.list_categories(db, current_user, type)


@router.post("/", response_model=CategoryResponse, status_code=201)
def create_category(
    payload: CategoryCreate,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    return category_service.create_user_category(db, current_user, payload.name, payload.type, payload.icon)


@router.put("/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: int,
    payload: CategoryUpdate,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    return category_service.update_user_category(
        db, current_user, category_id, payload.name, payload.type, payload.icon
    )


@router.delete("/{category_id}")
def delete_category(
    category_id: int,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    return category_service.delete_user_category(db, current_user, category_id)