from typing import Optional
from datetime import date
from fastapi import HTTPException
from app.repositories import category_repo
from app.schemas.transaction_schema import TransactionCreate
from app.repositories.transaction_repo import TransactionRepository

class TransactionService:
    def __init__(self, repo: TransactionRepository):
        self.repo = repo

    def create(self, user_id: int, data: TransactionCreate):
        category = category_repo.get_category_by_id(self.repo.conn, data.category_id)
        if not category:
            raise HTTPException(status_code=404, detail="Không tìm thấy danh mục")
        if category["user_id"] is not None and category["user_id"] != user_id:
            raise HTTPException(status_code=403, detail="Bạn không có quyền dùng danh mục này")
        if category["type"] != data.transaction_type.value.upper():
            raise HTTPException(
                status_code=400,
                detail="Loại giao dịch không khớp với loại danh mục",
            )
        return self.repo.create_transaction(user_id, data)

    def get_by_id(self, user_id: int, transaction_id: int):
        transaction = self.repo.get_transaction_by_id(user_id, transaction_id)
        if not transaction:
            raise HTTPException(status_code=404, detail="Không tìm thấy giao dịch")
        return transaction

    def get_list(self, user_id: int, skip: int, limit: int, start_date: Optional[date], end_date: Optional[date], min_amount: Optional[float], max_amount: Optional[float], category_id: Optional[int], keyword: Optional[str], tx_type: Optional[str] = None):
        return self.repo.get_transactions(user_id, skip, limit, start_date, end_date, min_amount, max_amount, category_id, keyword, tx_type=tx_type)

    def delete(self, user_id: int, transaction_id: int):
        success = self.repo.delete_transaction(user_id, transaction_id)
        if not success:
            raise HTTPException(status_code=404, detail="Không tìm thấy giao dịch")
        return success