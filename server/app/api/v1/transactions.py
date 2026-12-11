from fastapi import APIRouter, Depends, Query, status
from typing import List, Optional
from datetime import date

from app.api.deps import get_current_user
from app.db.pool import get_pool # Gọi get_pool thay vì get_session
from app.schemas.transaction_schema import TransactionResponse, TransactionCreate, TransactionUpdate
from app.services.transaction_service import TransactionService
from app.repositories.transaction_repo import TransactionRepository
from typing import Literal, Optional
from fastapi import APIRouter, Depends, File, Query, Response, UploadFile

from app.api.deps import get_current_user, get_db
from app.repositories import transaction_repo
from app.services import ingestion_service

router = APIRouter()
@router.post("/import-file")
async def import_transactions_file(
    file: UploadFile = File(...),
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    content = await file.read()
    return ingestion_service.import_transactions_from_file(db, current_user, file, content)


@router.get("/export-file")
def export_transactions_file(
    format: Literal["csv", "xlsx"] = Query(default="csv"),
    tx_type: Optional[Literal["INCOME", "EXPENSE"]] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    # Gọi hàm lấy danh sách giao dịch của user hiện tại trong transaction_repo
    # (nếu tên hàm khác, đổi lại cho khớp với transaction_repo.py)
    rows = transaction_repo.get_transactions_by_user(
        db,
        current_user["id"],
        tx_type=tx_type,
        start_date=start_date,
        end_date=end_date,
    )
    data, media_type, filename = ingestion_service.export_transactions_to_buffer(rows, format)
    return Response(
        content=data,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )



# Tự động lấy và trả kết nối DB từ Pool của Thành viên 1
def get_db_connection():
    pool = get_pool()
    conn = pool.connection()
    try:
        yield conn
    finally:
        conn.close()

def get_transaction_service(conn = Depends(get_db_connection)):
    repo = TransactionRepository(conn)
    return TransactionService(repo)

@router.post("/", status_code=status.HTTP_201_CREATED)
def create_transaction(
    data: TransactionCreate,
    current_user: dict = Depends(get_current_user),
    service: TransactionService = Depends(get_transaction_service)
):
    return service.create(current_user["id"], data)

@router.get("/")
def get_transactions(
    skip: int = 0, limit: int = 20,
    start_date: Optional[date] = None, end_date: Optional[date] = None,
    min_amount: Optional[float] = None, max_amount: Optional[float] = None,
    category_id: Optional[int] = None, keyword: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
    service: TransactionService = Depends(get_transaction_service)
):
    return service.get_list(current_user["id"], skip, limit, start_date, end_date, min_amount, max_amount, category_id, keyword)

@router.get("/{transaction_id}")
def get_transaction(transaction_id: int, current_user: dict = Depends(get_current_user), service: TransactionService = Depends(get_transaction_service)):
    return service.get_by_id(current_user["id"], transaction_id)

@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(transaction_id: int, current_user: dict = Depends(get_current_user), service: TransactionService = Depends(get_transaction_service)):
    service.delete(current_user["id"], transaction_id)