from datetime import date
from typing import Any, Dict, List


class AnalyticsRepository:
    def __init__(self, conn):
        self.conn = conn

    def _fetchall_dict(self, cursor) -> List[Dict[str, Any]]:
        rows = cursor.fetchall()
        if not rows:
            return []
        if isinstance(rows[0], dict):
            return rows
        columns = [col[0] for col in cursor.description]
        return [dict(zip(columns, row)) for row in rows]

    def get_summary_totals(
        self, user_id: int, start_date: date, end_date: date
    ) -> Dict[str, Any]:
        query = """
            SELECT
                COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END), 0) AS total_income,
                COALESCE(SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS total_expense,
                COUNT(*) AS transaction_count
            FROM transactions
            WHERE user_id = %s
              AND transaction_date BETWEEN %s AND %s
        """
        with self.conn.cursor() as cur:
            cur.execute(query, (user_id, start_date, end_date))
            row = cur.fetchone()
            if not row:
                return {"total_income": 0.0, "total_expense": 0.0, "transaction_count": 0}
            if isinstance(row, dict):
                return {
                    "total_income": float(row.get("total_income") or 0),
                    "total_expense": float(row.get("total_expense") or 0),
                    "transaction_count": int(row.get("transaction_count") or 0),
                }
            return {
                "total_income": float(row[0] or 0),
                "total_expense": float(row[1] or 0),
                "transaction_count": int(row[2] or 0),
            }

    def get_category_breakdown(
        self,
        user_id: int,
        tx_type: str,
        start_date: date,
        end_date: date,
    ) -> List[Dict[str, Any]]:
        query = """
            SELECT
                t.category_id,
                COALESCE(c.name, 'Chưa phân loại') AS category_name,
                COALESCE(SUM(t.amount), 0) AS total_amount,
                COUNT(t.id) AS transaction_count
            FROM transactions t
            LEFT JOIN categories c ON t.category_id = c.id
            WHERE t.user_id = %s
              AND t.type = %s
              AND t.transaction_date BETWEEN %s AND %s
            GROUP BY t.category_id, c.name
            ORDER BY total_amount DESC
        """
        with self.conn.cursor() as cur:
            cur.execute(query, (user_id, tx_type.upper(), start_date, end_date))
            return self._fetchall_dict(cur)

    def get_spending_trends(
        self,
        user_id: int,
        granularity: str,
        start_date: date,
        end_date: date,
    ) -> List[Dict[str, Any]]:
        format_map = {
            "day": "%Y-%m-%d",
            "month": "%Y-%m",
            "year": "%Y",
        }
        mysql_format = format_map[granularity]

        query = """
            SELECT
                DATE_FORMAT(transaction_date, %s) AS period_label,
                COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END), 0) AS total_income,
                COALESCE(SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS total_expense
            FROM transactions
            WHERE user_id = %s
              AND transaction_date BETWEEN %s AND %s
            GROUP BY DATE_FORMAT(transaction_date, %s)
            ORDER BY period_label ASC
        """
        with self.conn.cursor() as cur:
            cur.execute(query, (mysql_format, user_id, start_date, end_date, mysql_format))
            return self._fetchall_dict(cur)