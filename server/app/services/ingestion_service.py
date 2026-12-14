import io
import logging
from typing import Any, Dict, List, Optional, Tuple
import pandas as pd
from fastapi import HTTPException, UploadFile, status

from app.repositories import category_repo
from app.repositories.transaction_repo import TransactionRepository
from app.services.categorization_service import auto_categorize_transaction

logger = logging.getLogger(__name__)


COLUMN_ALIASES = {
    "date": "transaction_date",
    "ngay": "transaction_date",
    "ngay giao dich": "transaction_date",
    "transaction_date": "transaction_date",
    "amount": "amount",
    "so tien": "amount",
    "gia tri": "amount",
    "note": "note",
    "noi dung": "note",
    "dien giai": "note",
    "mo ta": "note",
    "description": "note",
    "type": "type",
    "loai": "type",
    "loai giao dich": "type",
    "payment_method": "payment_method",
    "phuong thuc": "payment_method",
}


def _read_uploaded_dataframe(file: UploadFile, content: bytes) -> pd.DataFrame:
    filename = (file.filename or "").lower()
    if filename.endswith(".csv"):
        for encoding in ("utf-8-sig", "utf-8", "cp1258", "latin1"):
            try:
                return pd.read_csv(io.BytesIO(content), encoding=encoding)
            except UnicodeDecodeError:
                continue
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Không đọc được encoding của file CSV")
    elif filename.endswith((".xlsx", ".xls")):
        try:
            return pd.read_excel(io.BytesIO(content))
        except Exception as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"File Excel không hợp lệ: {exc}")
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Chỉ hỗ trợ file định dạng .csv, .xlsx hoặc .xls",
        )


def _normalize_columns(df: pd.DataFrame) -> pd.DataFrame:
    rename_map: Dict[str, str] = {}
    for col in df.columns:
        key = str(col).strip().lower()
        if key in COLUMN_ALIASES:
            rename_map[col] = COLUMN_ALIASES[key]
    return df.rename(columns=rename_map)


def _parse_amount(raw_val: Any) -> Optional[float]:
    if pd.isna(raw_val):
        return None
    if isinstance(raw_val, (int, float)):
        return float(raw_val)
    s = str(raw_val).strip()
    if not s:
        return None
    # Loại bỏ ký tự tiền tệ và khoảng trắng, xử lý dấu phẩy/chấm phân cách hàng nghìn
    s = s.lower().replace("vnd", "").replace("vnđ", "").replace("đ", "").replace(" ", "")
    if "," in s and "." in s:
        if s.rfind(",") > s.rfind("."):
            # VD: 1.000.000,50
            s = s.replace(".", "").replace(",", ".")
        else:
            # VD: 1,000,000.50
            s = s.replace(",", "")
    elif "," in s:
        parts = s.split(",")
        if len(parts) > 2 or (len(parts) == 2 and len(parts[1]) == 3):
            s = s.replace(",", "")
        else:
            s = s.replace(",", ".")
    elif "." in s:
        parts = s.split(".")
        if len(parts) > 2 or (len(parts) == 2 and len(parts[1]) == 3):
            s = s.replace(".", "")
    try:
        return float(s)
    except ValueError:
        return None


def _parse_type(raw_type: Any, numeric_amount: float) -> Optional[str]:
    if raw_type is not None and not pd.isna(raw_type):
        val = str(raw_type).strip().upper()
        if val in ("INCOME", "THU", "THU NHAP", "CREDIT", "+"):
            return "INCOME"
        if val in ("EXPENSE", "CHI", "CHI TIEU", "DEBIT", "-"):
            return "EXPENSE"
    if numeric_amount < 0:
        return "EXPENSE"
    if numeric_amount > 0:
        return "INCOME"
    return None


def import_transactions_from_file(conn, current_user: Dict[str, Any], file: UploadFile, content: bytes) -> Dict[str, Any]:
    user_id = current_user["id"]
    df = _read_uploaded_dataframe(file, content)
    df = _normalize_columns(df)
    df = df.dropna(how="all")

    required_cols = {"transaction_date", "amount"}
    if not required_cols.issubset(set(df.columns)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File thiếu cột bắt buộc (cần có cột ngày giao dịch và số tiền)",
        )

    categories = category_repo.get_categories_for_user(conn, user_id)
    transaction_repository = TransactionRepository(conn)

    imported_count = 0
    skipped_count = 0
    errors: List[Dict[str, Any]] = []

    for idx, row in df.iterrows():
        row_num = int(idx) + 2  # tính cả dòng header

        parsed_date = pd.to_datetime(row.get("transaction_date"), errors="coerce")
        if pd.isna(parsed_date):
            skipped_count += 1
            errors.append({"row": row_num, "reason": "Ngày giao dịch không hợp lệ"})
            continue

        raw_amt = _parse_amount(row.get("amount"))
        if raw_amt is None or raw_amt == 0:
            skipped_count += 1
            errors.append({"row": row_num, "reason": "Số tiền không hợp lệ hoặc bằng 0"})
            continue

        tx_type = _parse_type(row.get("type"), raw_amt)
        if tx_type not in ("INCOME", "EXPENSE"):
            skipped_count += 1
            errors.append({"row": row_num, "reason": "Không xác định được loại giao dịch (INCOME/EXPENSE)"})
            continue

        amount = round(abs(raw_amt), 2)
        note_val = row.get("note")
        note = "" if note_val is None or pd.isna(note_val) else str(note_val).strip()

        pm_val = row.get("payment_method")
        payment_method = (
            "BANK_TRANSFER"
            if pm_val is None or pd.isna(pm_val) or not str(pm_val).strip()
            else str(pm_val).strip().upper()
        )

        category_id = auto_categorize_transaction(note, tx_type, categories)

        try:
            transaction_repository.create_transaction_record(
                user_id=user_id,
                category_id=category_id,
                amount=amount,
                transaction_type=tx_type,
                transaction_date=parsed_date.date(),
                note=note or None,
                payment_method=payment_method,
            )
            imported_count += 1
        except Exception:
            conn.rollback()
            skipped_count += 1
            logger.exception("Failed to import transaction at row %s", row_num)
            errors.append({"row": row_num, "reason": "Không thể lưu giao dịch"})

    return {
        "imported_count": imported_count,
        "skipped_count": skipped_count,
        "errors": errors,
    }


def export_transactions_to_buffer(
    rows: List[Dict[str, Any]],
    file_format: str = "csv",
) -> Tuple[bytes, str, str]:
    """
    Trả về (file_bytes, media_type, filename).
    """
    if rows:
        df = pd.DataFrame(rows)
        keep_cols = [c for c in ["id", "transaction_date", "type", "amount", "category_name", "payment_method", "note"] if c in df.columns]
        if keep_cols:
            df = df[keep_cols]
    else:
        df = pd.DataFrame(columns=["id", "transaction_date", "type", "amount", "category_name", "payment_method", "note"])

    fmt = file_format.lower()
    if fmt == "xlsx":
        buf = io.BytesIO()
        with pd.ExcelWriter(buf, engine="openpyxl") as writer:
            df.to_excel(writer, index=False, sheet_name="Transactions")
        return (
            buf.getvalue(),
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "transactions_export.xlsx",
        )

    csv_text = df.to_csv(index=False, encoding="utf-8-sig")
    return (
        csv_text.encode("utf-8-sig"),
        "text/csv; charset=utf-8",
        "transactions_export.csv",
    )