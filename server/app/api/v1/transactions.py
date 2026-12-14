from datetime import date
from typing import Optional, Literal
from fastapi import APIRouter, Depends, File, Query, Response, UploadFile, status
from pymysql.connections import Connection

from app.api.deps import get_current_user, get_db
from app.repositories.transaction_repo import TransactionRepository
from app.schemas.transaction_schema import TransactionCreate
from app.services.ingestion_service import (
    export_transactions_to_buffer,
    import_transactions_from_file,
)
from app.services.transaction_service import TransactionService

router = APIRouter(prefix="/transactions", tags=["Transactions"])


@router.post("/import-file")
async def import_transactions_file(
    file: UploadFile = File(...),
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    content = await file.read()
    return import_transactions_from_file(db, current_user, file, content)


@router.get("/export-file")
def export_transactions_file(
    format: Literal["csv", "xlsx"] = Query(default="csv"),
    tx_type: Optional[Literal["INCOME", "EXPENSE"]] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    rows = TransactionRepository(db).get_transactions_by_user(
        current_user["id"],
        tx_type=tx_type,
        start_date=start_date,
        end_date=end_date,
    )
    data, media_type, filename = export_transactions_to_buffer(rows, format)
    return Response(
        content=data,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


def get_transaction_service(conn: Connection = Depends(get_db)) -> TransactionService:
    return TransactionService(TransactionRepository(conn))


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_transaction(
    data: TransactionCreate,
    current_user: dict = Depends(get_current_user),
    service: TransactionService = Depends(get_transaction_service),
):
    return service.create(current_user["id"], data)


@router.get("/")
def get_transactions(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=500),
    tx_type: Optional[Literal["INCOME", "EXPENSE"]] = Query(default=None),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    min_amount: Optional[float] = None,
    max_amount: Optional[float] = None,
    category_id: Optional[int] = None,
    keyword: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
    service: TransactionService = Depends(get_transaction_service),
):
    return service.get_list(
        current_user["id"],
        skip,
        limit,
        start_date,
        end_date,
        min_amount,
        max_amount,
        category_id,
        keyword,
        tx_type=tx_type,
    )


@router.get("/{transaction_id}")
def get_transaction(
    transaction_id: int,
    current_user: dict = Depends(get_current_user),
    service: TransactionService = Depends(get_transaction_service),
):
    return service.get_by_id(current_user["id"], transaction_id)


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(
    transaction_id: int,
    current_user: dict = Depends(get_current_user),
    service: TransactionService = Depends(get_transaction_service),
):
    service.delete(current_user["id"], transaction_id)