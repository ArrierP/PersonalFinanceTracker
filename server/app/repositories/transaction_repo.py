from typing import Optional, List
from datetime import date
from app.schemas.transaction_schema import TransactionCreate

class TransactionRepository:
    def __init__(self, conn):
        self.conn = conn

    def create_transaction(self, user_id: int, data: TransactionCreate) -> dict:
        return self.create_transaction_record(
            user_id=user_id,
            category_id=data.category_id,
            amount=data.amount,
            transaction_type=data.transaction_type.value,
            transaction_date=data.transaction_date,
            note=data.note,
            payment_method=data.wallet,
        )

    def create_transaction_record(
        self,
        user_id: int,
        category_id: Optional[int],
        amount: float,
        transaction_type: str,
        transaction_date: date,
        note: Optional[str],
        payment_method: str,
    ) -> dict:
        with self.conn.cursor() as cursor:
            sql = """
                INSERT INTO transactions (user_id, category_id, amount, type, transaction_date, note, payment_method)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """
            cursor.execute(sql, (
                user_id, category_id, amount, transaction_type.upper(),
                transaction_date, note, payment_method
            ))
            self.conn.commit()
            cursor.execute("SELECT * FROM transactions WHERE id = %s", (cursor.lastrowid,))
            return cursor.fetchone()

    def get_transactions_by_user(
        self,
        user_id: int,
        tx_type: Optional[str] = None,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
    ) -> List[dict]:
        query = """
            SELECT t.*, c.name AS category_name
            FROM transactions AS t
            LEFT JOIN categories AS c ON c.id = t.category_id
            WHERE t.user_id = %s
        """
        params = [user_id]

        if tx_type is not None:
            query += " AND t.type = %s"
            params.append(tx_type)
        if start_date is not None:
            query += " AND t.transaction_date >= %s"
            params.append(start_date)
        if end_date is not None:
            query += " AND t.transaction_date <= %s"
            params.append(end_date)

        query += " ORDER BY t.transaction_date DESC, t.id DESC"
        with self.conn.cursor() as cursor:
            cursor.execute(query, tuple(params))
            return cursor.fetchall()

    def get_transaction_by_id(self, user_id: int, transaction_id: int) -> Optional[dict]:
        with self.conn.cursor() as cursor:
            cursor.execute("SELECT * FROM transactions WHERE id = %s AND user_id = %s", (transaction_id, user_id))
            return cursor.fetchone()

    def get_transactions(
        self, user_id: int, skip: int = 0, limit: int = 20,
        start_date: Optional[date] = None, end_date: Optional[date] = None,
        min_amount: Optional[float] = None, max_amount: Optional[float] = None,
        category_id: Optional[int] = None, keyword: Optional[str] = None,
        tx_type: Optional[str] = None,
    ) -> List[dict]:
        with self.conn.cursor() as cursor:
            query = "SELECT * FROM transactions WHERE user_id = %s"
            params = [user_id]

            if tx_type in ("INCOME", "EXPENSE"):
                query += " AND type = %s"
                params.append(tx_type)
            if start_date:
                query += " AND transaction_date >= %s"
                params.append(start_date)
            if end_date:
                query += " AND transaction_date <= %s"
                params.append(end_date)
            if min_amount is not None:
                query += " AND amount >= %s"
                params.append(min_amount)
            if max_amount is not None:
                query += " AND amount <= %s"
                params.append(max_amount)
            if category_id is not None:
                query += " AND category_id = %s"
                params.append(category_id)
            if keyword:
                query += " AND note LIKE %s"
                params.append(f"%{keyword}%")

            query += " ORDER BY transaction_date DESC, id DESC LIMIT %s OFFSET %s"
            params.extend([limit, skip])

            cursor.execute(query, tuple(params))
            return cursor.fetchall()

    def delete_transaction(self, user_id: int, transaction_id: int) -> bool:
        with self.conn.cursor() as cursor:
            affected = cursor.execute("DELETE FROM transactions WHERE id = %s AND user_id = %s", (transaction_id, user_id))
            self.conn.commit()
            return affected > 0