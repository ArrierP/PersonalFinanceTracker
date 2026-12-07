import re
import unicodedata
from typing import Dict, List, Optional, Tuple


def normalize_text(text: Optional[str]) -> str:
    if not text:
        return ""
    text = text.lower().strip()
    # Bỏ dấu tiếng Việt để khớp từ khóa linh hoạt
    no_accent = "".join(
        ch for ch in unicodedata.normalize("NFD", text) if unicodedata.category(ch) != "Mn"
    )
    no_accent = no_accent.replace("đ", "d")
    no_accent = re.sub(r"\s+", " ", no_accent)
    return no_accent


# Map tên danh mục (khớp với bảng categories trong schema.sql) -> danh sách regex patterns
CATEGORY_RULES: Dict[str, List[str]] = {
    "Dining Out": [
        r"\b(highlands|phuc long|katinat|starbucks|cafe|ca phe|tra sua|com tam|bun|pho|banh mi|an sang|an trua|an toi|grabfood|shopeefood|lotteria|kfc|mcdonald)\b",
    ],
    "Groceries": [
        r"\b(bach hoa xanh|bhx|winmart|vinmart|coopmart|go!|big c|aeon|sieuthi|sieu thi|tap hoa|rau|thit|ca)\b",
    ],
    "Transportation": [
        r"\b(grab|be|xanh sm|gojek|xang|petrolimex|pvoil|gui xe|ve xe|taxi|cao toc|ectc|vrtc)\b",
    ],
    "Utilities": [
        r"\b(evn|tien dien|dien luc|tien nuoc|cap nuoc|internet|wifi|fpt|viettel|vnpt|4g|5g|nap tien dien thoai)\b",
    ],
    "Rent": [
        r"\b(tien nha|thue nha|tien phong|thue phong|chung cu|phi quan ly|coc nha)\b",
    ],
    "Healthcare": [
        r"\b(benh vien|phong kham|nha thuoc|pharmacity|long chau|an khang|kham benh|xet nghiem|thuoc)\b",
    ],
    "Education": [
        r"\b(hoc phi|khoa hoc|sach|tai lieu|udemy|coursera|ielts|toeic|nha sach|fahasa)\b",
    ],
    "Entertainment": [
        r"\b(cgv|lotte cinema|galaxy|netflix|spotify|youtube premium|game|steam|karaoke|du lich|khach san)\b",
    ],
    "Insurance": [
        r"\b(bao hiem|bhxh|bhyt|prudential|manulife|aia|bao viet)\b",
    ],
    "Investments": [
        r"\b(chung khoan|ssi|vndirect|tcbs|vps|vang|sjc|doji|etf|tiet kiem|dau tu|crypto)\b",
    ],
    "Salary": [
        r"\b(luong|salary|thuong|kpi|phu cap|tro cap)\b",
    ],
    "Freelance": [
        r"\b(freelance|du an|project|hoa hong|commission|chuyen khoan khach|thanh toan job)\b",
    ],
}


def _build_category_lookup(categories: List[Dict]) -> Dict[Tuple[str, str], int]:
    """
    Trả về dict {(category_name_lower, type): category_id}.
    Ưu tiên danh mục riêng của user (user_id != None) hơn danh mục hệ thống (user_id == None).
    """
    lookup: Dict[Tuple[str, str], int] = {}

    # Nạp mặc định trước
    for cat in categories:
        if cat.get("user_id") is None:
            key = (cat["name"].strip().lower(), cat["type"])
            lookup[key] = cat["id"]

    # Ghi đè bằng danh mục của user nếu trùng tên và type
    for cat in categories:
        if cat.get("user_id") is not None:
            key = (cat["name"].strip().lower(), cat["type"])
            lookup[key] = cat["id"]

    return lookup


def auto_categorize_transaction(
    note: Optional[str],
    tx_type: str,
    categories: List[Dict],
) -> Optional[int]:
    """
    Trả về category_id phù hợp nhất dựa trên note và tx_type ('INCOME' hoặc 'EXPENSE').
    Nếu không khớp rule nào thì trả về None.
    """
    normalized_note = normalize_text(note)
    if not normalized_note:
        return None

    lookup = _build_category_lookup(categories)

    for cat_name, patterns in CATEGORY_RULES.items():
        cat_id = lookup.get((cat_name.lower(), tx_type))
        if not cat_id:
            continue

        for pattern in patterns:
            if re.search(pattern, normalized_note):
                return cat_id

    return None