from typing import Any, Dict, List, Optional

def get_budgets_for_user(
    conn,
    user_id: int,
    month: Optional[int] = None,
    year: Optional[int] = None,
) -> List[Dict[str, Any]]:
    sql = """
        SELECT id, user_id, category_id, amount_limit, month, year, created_at, updated_at
        FROM budgets
        WHERE user_id = %s
    """
    params: List[Any] = [user_id]

    if month is not None:
        sql += " AND month = %s"
        params.append(month)

    if year is not None:
        sql += " AND year = %s"
        params.append(year)

    sql += " ORDER BY year DESC, month DESC, id ASC"

    with conn.cursor() as cursor:
        cursor.execute(sql, params)
        rows = cursor.fetchall()
    return rows

def get_budget_by_id(conn, budget_id: int) -> Optional[Dict[str, Any]]:
    sql = """
        SELECT id, user_id, category_id, amount_limit, month, year, created_at, updated_at
        FROM budgets
        WHERE id = %s
    """
    with conn.cursor() as cursor:
        cursor.execute(sql, (budget_id,))
        return cursor.fetchone()

def exists_duplicate_budget(
    conn,
    user_id: int,
    category_id: Optional[int],
    month: int,
    year: int,
    exclude_id: Optional[int] = None,
) -> bool:
    sql = """
        SELECT id
        FROM budgets
        WHERE user_id = %s
          AND month = %s
          AND year = %s
    """
    params: List[Any] = [user_id, month, year]

    if category_id is None:
        sql += " AND category_id IS NULL"
    else:
        sql += " AND category_id = %s"
        params.append(category_id)

    if exclude_id is not None:
        sql += " AND id != %s"
        params.append(exclude_id)

    with conn.cursor() as cursor:
        cursor.execute(sql, params)
        return cursor.fetchone() is not None

def create_budget(
    conn,
    user_id: int,
    category_id: Optional[int],
    amount_limit: float,
    month: int,
    year: int,
) -> int:
    sql = """
        INSERT INTO budgets (user_id, category_id, amount_limit, month, year)
        VALUES (%s, %s, %s, %s, %s)
    """
    with conn.cursor() as cursor:
        cursor.execute(sql, (user_id, category_id, amount_limit, month, year))
        conn.commit()
        return cursor.lastrowid

def update_budget(
    conn,
    budget_id: int,
    user_id: int,
    category_id: Optional[int],
    amount_limit: float,
    month: int,
    year: int,
) -> bool:
    sql = """
        UPDATE budgets
        SET category_id = %s, amount_limit = %s, month = %s, year = %s
        WHERE id = %s AND user_id = %s
    """
    with conn.cursor() as cursor:
        cursor.execute(sql, (category_id, amount_limit, month, year, budget_id, user_id))
        conn.commit()
        return cursor.rowcount > 0


def delete_budget(conn, budget_id: int, user_id: int) -> bool:
    sql = "DELETE FROM budgets WHERE id = %s AND user_id = %s"
    with conn.cursor() as cursor:
        cursor.execute(sql, (budget_id, user_id))
        conn.commit()
        return cursor.rowcount > 0

def sum_expense(
    conn,
    user_id: int,
    category_id: Optional[int],
    month: int,
    year: int,
) -> float:
    sql = """
        SELECT COALESCE(SUM(amount), 0) AS total
        FROM transactions
        WHERE user_id = %s
          AND type = 'EXPENSE'
          AND MONTH(transaction_date) = %s
          AND YEAR(transaction_date) = %s
    """
    params: List[Any] = [user_id, month, year]

    if category_id is not None:
        sql += " AND category_id = %s"
        params.append(category_id)

    with conn.cursor() as cursor:
        cursor.execute(sql, params)
        row = cursor.fetchone()
    if not row:
        return 0.0
    return float(row["total"])
