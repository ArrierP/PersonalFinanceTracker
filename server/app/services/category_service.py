from typing import Any, Dict, List, Optional
from fastapi import HTTPException, status

from app.repositories import category_repo


def _to_category_dict(row: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "name": row["name"],
        "type": row["type"],
        "icon": row.get("icon"),
        "is_default": row["user_id"] is None,
    }


def list_categories(conn, current_user: Dict[str, Any], category_type: Optional[str] = None) -> List[Dict[str, Any]]:
    user_id = current_user["id"]
    rows = category_repo.get_categories_for_user(conn, user_id, category_type)
    return [_to_category_dict(r) for r in rows]


def create_user_category(conn, current_user: Dict[str, Any], name: str, category_type: str, icon: Optional[str]) -> Dict[str, Any]:
    user_id = current_user["id"]
    clean_name = name.strip()
    if not clean_name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Tên danh mục không được để trống")

    if category_repo.exists_duplicate_category(conn, user_id, clean_name, category_type):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Danh mục này đã tồn tại")

    new_id = category_repo.create_category(conn, user_id, clean_name, category_type, icon)
    created = category_repo.get_category_by_id(conn, new_id)
    return _to_category_dict(created)


def update_user_category(
    conn,
    current_user: Dict[str, Any],
    category_id: int,
    name: Optional[str],
    category_type: Optional[str],
    icon: Optional[str],
) -> Dict[str, Any]:
    user_id = current_user["id"]
    existing = category_repo.get_category_by_id(conn, category_id)

    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy danh mục")

    if existing["user_id"] is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Không thể sửa danh mục mặc định của hệ thống")

    if existing["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Bạn không có quyền sửa danh mục này")

    new_name = name.strip() if name is not None else existing["name"]
    new_type = category_type if category_type is not None else existing["type"]
    new_icon = icon if icon is not None else existing.get("icon")

    if not new_name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Tên danh mục không được để trống")

    if category_repo.exists_duplicate_category(conn, user_id, new_name, new_type, exclude_id=category_id):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Tên danh mục đã bị trùng")

    category_repo.update_category(conn, category_id, user_id, new_name, new_type, new_icon)
    updated = category_repo.get_category_by_id(conn, category_id)
    return _to_category_dict(updated)


def delete_user_category(conn, current_user: Dict[str, Any], category_id: int) -> Dict[str, str]:
    user_id = current_user["id"]
    existing = category_repo.get_category_by_id(conn, category_id)

    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Không tìm thấy danh mục")

    if existing["user_id"] is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Không thể xóa danh mục mặc định của hệ thống")

    if existing["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Bạn không có quyền xóa danh mục này")

    used_count = category_repo.count_transactions_using_category(conn, category_id)
    if used_count > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Danh mục đang được sử dụng bởi {used_count} giao dịch, không thể xóa",
        )

    category_repo.delete_category(conn, category_id, user_id)
    return {"message": "Đã xóa danh mục thành công"}