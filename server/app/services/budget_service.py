from typing import Any, Dict, List, Optional
from fastapi import HTTPException, status
from app.repositories import budget_repo, category_repo

def _to_budget_dict(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "category_id": row["category_id"],
        "amount_limit": float(row["amount_limit"]),
        "month": row["month"],
        "year": row["year"],
    }

def _get_owned_budget(conn, user_id: int, budget_id: int) -> Dict[str, Any]:
    existing = budget_repo.get_budget_by_id(conn, budget_id)

    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy ngân sách")

    if existing["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Bạn không có quyền truy cập ngân sách này")

    return existing

def _validate_category(conn, user_id: int, category_id: Optional[int]) -> None:
    if category_id is None:
        return

    category = category_repo.get_category_by_id(conn, category_id)

    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy danh mục")

    if category["user_id"] is not None and category["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Bạn không có quyền dùng danh mục này")

    if category["type"] != "EXPENSE":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ngân sách chỉ áp dụng cho danh mục chi tiêu",
        )

def list_budgets(
    conn,
    current_user: Dict[str, Any],
    month: Optional[int] = None,
    year: Optional[int] = None,
) -> List[Dict[str, Any]]:
    user_id = current_user["id"]
    rows = budget_repo.get_budgets_for_user(conn, user_id, month, year)
    return [_to_budget_dict(r) for r in rows]

def create_budget(
    conn,
    current_user: Dict[str, Any],
    category_id: Optional[int],
    amount_limit: float,
    month: int,
    year: int,
) -> Dict[str, Any]:
    user_id = current_user["id"]

    _validate_category(conn, user_id, category_id)

    if budget_repo.exists_duplicate_budget(conn, user_id, category_id, month, year):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ngân sách cho kỳ này đã tồn tại",
        )

    new_id = budget_repo.create_budget(conn, user_id, category_id, amount_limit, month, year)
    created = budget_repo.get_budget_by_id(conn, new_id)
    return _to_budget_dict(created)

def get_budget(conn, current_user: Dict[str, Any], budget_id: int) -> Dict[str, Any]:
    existing = _get_owned_budget(conn, current_user["id"], budget_id)
    return _to_budget_dict(existing)

def update_budget(
    conn,
    current_user: Dict[str, Any],
    budget_id: int,
    category_id: Optional[int],
    amount_limit: Optional[float],
    month: Optional[int],
    year: Optional[int],
    category_id_provided: bool = False,
) -> Dict[str, Any]:
    user_id = current_user["id"]
    existing = _get_owned_budget(conn, user_id, budget_id)

    new_category_id = category_id if category_id_provided else existing["category_id"]
    new_amount_limit = amount_limit if amount_limit is not None else float(existing["amount_limit"])
    new_month = month if month is not None else existing["month"]
    new_year = year if year is not None else existing["year"]

    _validate_category(conn, user_id, new_category_id)

    if budget_repo.exists_duplicate_budget(
        conn, user_id, new_category_id, new_month, new_year, exclude_id=budget_id
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ngân sách cho kỳ này đã tồn tại",
        )

    budget_repo.update_budget(
        conn, budget_id, user_id, new_category_id, new_amount_limit, new_month, new_year
    )
    updated = budget_repo.get_budget_by_id(conn, budget_id)
    return _to_budget_dict(updated)

def delete_budget(conn, current_user: Dict[str, Any], budget_id: int) -> Dict[str, str]:
    user_id = current_user["id"]
    _get_owned_budget(conn, user_id, budget_id)

    budget_repo.delete_budget(conn, budget_id, user_id)
    return {"message": "Đã xóa ngân sách thành công"}

def get_budget_progress(conn, current_user: Dict[str, Any], budget_id: int) -> Dict[str, Any]:
    user_id = current_user["id"]
    budget = _get_owned_budget(conn, user_id, budget_id)

    amount_limit = float(budget["amount_limit"])
    spent = budget_repo.sum_expense(
        conn, user_id, budget["category_id"], budget["month"], budget["year"]
    )
    remaining = amount_limit - spent
    percent_used = round(spent / amount_limit * 100, 2) if amount_limit > 0 else 0.0

    if percent_used >= 100:
        progress_status = "EXCEEDED"
        message = "Đã vượt ngân sách"
    elif percent_used >= 80:
        progress_status = "WARNING"
        message = "Sắp chạm hạn mức ngân sách"
    else:
        progress_status = "OK"
        message = "Chi tiêu đang trong ngân sách"

    return {
        "budget_id": budget["id"],
        "category_id": budget["category_id"],
        "month": budget["month"],
        "year": budget["year"],
        "amount_limit": amount_limit,
        "spent": spent,
        "remaining": remaining,
        "percent_used": percent_used,
        "status": progress_status,
        "message": message,
    }
