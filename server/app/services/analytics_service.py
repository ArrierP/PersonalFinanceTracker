from datetime import date, timedelta
from typing import Literal, Optional, Tuple

import pandas as pd
from fastapi import HTTPException, status

from app.repositories.analytics_repo import AnalyticsRepository
from app.schemas.analytics_schema import (
    CategoryBreakdownItem,
    CategoryBreakdownResponse,
    SpendingTrendPoint,
    SpendingTrendsResponse,
    SummaryResponse,
)


class AnalyticsService:
    def __init__(self, repo: AnalyticsRepository):
        self.repo = repo

    # ------------------------------------------------------------------ #
    #  Helper: tính khoảng ngày mặc định
    # ------------------------------------------------------------------ #
    def _resolve_date_range(
        self,
        period: Literal["day", "month", "year"],
        start_date: Optional[date],
        end_date: Optional[date],
        is_trend: bool = False,
    ) -> Tuple[date, date]:
        today = date.today()

        if start_date is None and end_date is None:
            end_date = today
            if is_trend:
                if period == "day":
                    start_date = today - timedelta(days=29)
                elif period == "month":
                    start_date = today.replace(month=1, day=1)
                else:
                    start_date = date(today.year - 2, 1, 1)
            else:
                if period == "day":
                    start_date = today
                elif period == "month":
                    start_date = today.replace(day=1)
                else:
                    start_date = today.replace(month=1, day=1)
        elif start_date is None:
            if period == "day":
                start_date = end_date
            elif period == "month":
                start_date = end_date.replace(day=1)
            else:
                start_date = end_date.replace(month=1, day=1)
        elif end_date is None:
            end_date = today

        if start_date > end_date:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="start_date phải nhỏ hơn hoặc bằng end_date.",
            )

        return start_date, end_date

    # ------------------------------------------------------------------ #
    #  1. Summary
    # ------------------------------------------------------------------ #
    def get_summary(
        self,
        user_id: int,
        period: Literal["day", "month", "year"] = "month",
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
    ) -> SummaryResponse:
        is_custom = start_date is not None or end_date is not None
        resolved_start, resolved_end = self._resolve_date_range(
            period, start_date, end_date, is_trend=False
        )

        totals = self.repo.get_summary_totals(user_id, resolved_start, resolved_end)
        total_income = round(totals["total_income"], 2)
        total_expense = round(totals["total_expense"], 2)
        net_balance = round(total_income - total_expense, 2)
        savings_rate = (
            round((net_balance / total_income) * 100, 2)
            if total_income > 0
            else 0.0
        )

        return SummaryResponse(
            period="custom" if is_custom else period,
            start_date=resolved_start,
            end_date=resolved_end,
            total_income=total_income,
            total_expense=total_expense,
            net_balance=net_balance,
            savings_rate=savings_rate,
            transaction_count=totals["transaction_count"],
        )

    # ------------------------------------------------------------------ #
    #  2. Category Breakdown
    # ------------------------------------------------------------------ #
    def get_category_breakdown(
        self,
        user_id: int,
        tx_type: Literal["EXPENSE", "INCOME"] = "EXPENSE",
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
    ) -> CategoryBreakdownResponse:
        response_type = tx_type.lower()
        resolved_start, resolved_end = self._resolve_date_range(
            "month", start_date, end_date, is_trend=False
        )
        rows = self.repo.get_category_breakdown(
            user_id, tx_type, resolved_start, resolved_end
        )

        if not rows:
            return CategoryBreakdownResponse(
                type=response_type,
                start_date=resolved_start,
                end_date=resolved_end,
                total_amount=0.0,
                items=[],
            )

        df = pd.DataFrame(rows)
        df["total_amount"] = df["total_amount"].astype(float)
        grand_total = float(df["total_amount"].sum())

        # ✅ SỬA: tránh gán scalar cho Series khi grand_total = 0
        if grand_total > 0:
            df["percentage"] = (df["total_amount"] / grand_total * 100).round(2)
        else:
            df["percentage"] = 0.0

        items = [
            CategoryBreakdownItem(
                category_id=(
                    int(row["category_id"])
                    if pd.notna(row["category_id"])
                    else None
                ),
                category_name=str(row["category_name"]),
                total_amount=round(float(row["total_amount"]), 2),
                percentage=float(row["percentage"]),
                transaction_count=int(row["transaction_count"]),
            )
            for _, row in df.iterrows()
        ]

        return CategoryBreakdownResponse(
            type=response_type,
            start_date=resolved_start,
            end_date=resolved_end,
            total_amount=round(grand_total, 2),
            items=items,
        )

    # ------------------------------------------------------------------ #
    #  3. Spending Trends
    # ------------------------------------------------------------------ #
    def get_spending_trends(
        self,
        user_id: int,
        granularity: Literal["day", "month", "year"] = "month",
        start_date: Optional[date] = None,
        end_date: Optional[date] = None,
    ) -> SpendingTrendsResponse:
        resolved_start, resolved_end = self._resolve_date_range(
            granularity, start_date, end_date, is_trend=True
        )
        rows = self.repo.get_spending_trends(
            user_id, granularity, resolved_start, resolved_end
        )

        # ----- Tạo trục thời gian đầy đủ -----
        if granularity == "day":
            labels = pd.date_range(
                resolved_start, resolved_end, freq="D"
            ).strftime("%Y-%m-%d")
        elif granularity == "month":
            labels = pd.date_range(
                resolved_start.replace(day=1),
                resolved_end.replace(day=1),
                freq="MS",
            ).strftime("%Y-%m")
        else:
            # ✅ SỬA: dùng month=12, day=31 để bao trọn năm cuối
            labels = pd.date_range(
                resolved_start.replace(month=1, day=1),
                resolved_end.replace(month=12, day=31),
                freq="YS",
            ).strftime("%Y")

        base_df = pd.DataFrame({"period_label": list(labels)})

        if rows:
            data_df = pd.DataFrame(rows)
            data_df["total_income"] = data_df["total_income"].astype(float)
            data_df["total_expense"] = data_df["total_expense"].astype(float)
            merged_df = base_df.merge(
                data_df, on="period_label", how="left"
            ).fillna(0.0)
        else:
            merged_df = base_df.copy()
            merged_df["total_income"] = 0.0
            merged_df["total_expense"] = 0.0

        merged_df["net_balance"] = (
            merged_df["total_income"] - merged_df["total_expense"]
        )

        points = [
            SpendingTrendPoint(
                period_label=row["period_label"],
                total_income=round(float(row["total_income"]), 2),
                total_expense=round(float(row["total_expense"]), 2),
                net_balance=round(float(row["net_balance"]), 2),
            )
            for _, row in merged_df.iterrows()
        ]

        # Thống kê bổ sung
        avg_expense = (
            round(float(merged_df["total_expense"].mean()), 2)
            if not merged_df.empty
            else 0.0
        )

        peak_period = None
        if not merged_df.empty and merged_df["total_expense"].max() > 0:
            peak_idx = merged_df["total_expense"].idxmax()
            peak_period = str(merged_df.loc[peak_idx, "period_label"])

        change_percent = None
        if len(merged_df) >= 2:
            prev_val = float(merged_df.iloc[-2]["total_expense"])
            curr_val = float(merged_df.iloc[-1]["total_expense"])
            if prev_val > 0:
                change_percent = round(
                    ((curr_val - prev_val) / prev_val) * 100, 2
                )

        return SpendingTrendsResponse(
            granularity=granularity,
            start_date=resolved_start,
            end_date=resolved_end,
            average_expense=avg_expense,
            peak_period=peak_period,
            change_percent=change_percent,
            points=points,
        )