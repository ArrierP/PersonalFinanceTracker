from typing import Any, Dict, List, Optional


def get_categories_for_user(conn, user_id: int, category_type: Optional[str] = None) -> List[Dict[str, Any]]:
    sql = """
        SELECT id, user_id, name, type, icon, created_at
        FROM categories
        WHERE (user_id IS NULL OR user_id = %s)
    """
    params: List[Any] = [user_id]

    if category_type in ("INCOME", "EXPENSE"):
        sql += " AND type = %s"
        params.append(category_type)

    sql += " ORDER BY (user_id IS NULL) DESC, id ASC"

    with conn.cursor() as cursor:
        cursor.execute(sql, params)
        rows = cursor.fetchall()
    return rows


def get_category_by_id(conn, category_id: int) -> Optional[Dict[str, Any]]:
    sql = """
        SELECT id, user_id, name, type, icon, created_at
        FROM categories
        WHERE id = %s
    """
    with conn.cursor() as cursor:
        cursor.execute(sql, (category_id,))
        return cursor.fetchone()


def exists_duplicate_category(conn, user_id: int, name: str, category_type: str, exclude_id: Optional[int] = None) -> bool:
    sql = """
        SELECT id
        FROM categories
        WHERE LOWER(name) = LOWER(%s)
          AND type = %s
          AND (user_id IS NULL OR user_id = %s)
    """
    params: List[Any] = [name.strip(), category_type, user_id]

    if exclude_id is not None:
        sql += " AND id != %s"
        params.append(exclude_id)

    with conn.cursor() as cursor:
        cursor.execute(sql, params)
        return cursor.fetchone() is not None


def create_category(conn, user_id: int, name: str, category_type: str, icon: Optional[str]) -> int:
    sql = """
        INSERT INTO categories (user_id, name, type, icon)
        VALUES (%s, %s, %s, %s)
    """
    with conn.cursor() as cursor:
        cursor.execute(sql, (user_id, name.strip(), category_type, icon))
        conn.commit()
        return cursor.lastrowid


def update_category(conn, category_id: int, user_id: int, name: str, category_type: str, icon: Optional[str]) -> bool:
    sql = """
        UPDATE categories
        SET name = %s, type = %s, icon = %s
        WHERE id = %s AND user_id = %s
    """
    with conn.cursor() as cursor:
        cursor.execute(sql, (name.strip(), category_type, icon, category_id, user_id))
        conn.commit()
        return cursor.rowcount > 0


def count_transactions_using_category(conn, category_id: int) -> int:
    sql = "SELECT COUNT(*) AS total FROM transactions WHERE category_id = %s"
    with conn.cursor() as cursor:
        cursor.execute(sql, (category_id,))
        row = cursor.fetchone()
        if isinstance(row, dict):
            return int(row.get("total", 0))
        return int(row[0]) if row else 0


def delete_category(conn, category_id: int, user_id: int) -> bool:
    sql = "DELETE FROM categories WHERE id = %s AND user_id = %s"
    with conn.cursor() as cursor:
        cursor.execute(sql, (category_id, user_id))
        conn.commit()
        return cursor.rowcount > 0