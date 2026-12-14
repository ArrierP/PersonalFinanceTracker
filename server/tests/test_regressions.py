import os
from datetime import date
from io import BytesIO
from unittest import TestCase
from unittest.mock import Mock, patch

os.environ.setdefault("SECRET_KEY", "unit-test-secret-key-at-least-32-chars")

from fastapi import HTTPException, UploadFile

from app.main import app
from app.repositories.transaction_repo import TransactionRepository
from app.schemas.transaction_schema import TransactionCreate
from app.services.analytics_service import AnalyticsService
from app.services.budget_service import update_budget
from app.services.ingestion_service import _parse_amount, import_transactions_from_file
from app.services.transaction_service import TransactionService


class RouteRegistrationTests(TestCase):
    def test_api_routes_have_single_version_prefix(self):
        paths = app.openapi()["paths"]
        self.assertIn("/api/v1/categories/", paths)
        self.assertIn("/api/v1/budgets/", paths)
        self.assertIn("/api/v1/transactions/", paths)
        self.assertIn("/api/v1/transactions/import-file", paths)
        self.assertIn("/api/v1/transactions/export-file", paths)


class AnalyticsDateRangeTests(TestCase):
    def test_end_date_only_uses_period_start(self):
        service = AnalyticsService(repo=None)
        end_date = date(2026, 8, 17)

        self.assertEqual(
            service._resolve_date_range("day", None, end_date)[0],
            date(2026, 8, 17),
        )
        self.assertEqual(
            service._resolve_date_range("month", None, end_date)[0],
            date(2026, 8, 1),
        )
        self.assertEqual(
            service._resolve_date_range("year", None, end_date)[0],
            date(2026, 1, 1),
        )


class CategoryBreakdownTests(TestCase):
    def test_empty_expense_breakdown_returns_lowercase_type(self):
        repo = Mock()
        repo.get_category_breakdown.return_value = []
        service = AnalyticsService(repo)

        result = service.get_category_breakdown(
            user_id=7,
            tx_type="EXPENSE",
            start_date=date(2026, 12, 1),
            end_date=date(2026, 12, 11),
        )

        self.assertEqual(result.type, "expense")
        self.assertEqual(result.items, [])
        repo.get_category_breakdown.assert_called_once_with(
            7, "EXPENSE", date(2026, 12, 1), date(2026, 12, 11)
        )


class TransactionCategoryOwnershipTests(TestCase):
    def setUp(self):
        self.repo = Mock(spec=TransactionRepository)
        self.repo.conn = object()
        self.service = TransactionService(self.repo)
        self.payload = TransactionCreate(
            amount=10,
            transaction_date=date(2026, 8, 17),
            transaction_type="expense",
            category_id=3,
            wallet="CASH",
        )

    @patch("app.services.transaction_service.category_repo.get_category_by_id")
    def test_rejects_another_users_category(self, get_category):
        get_category.return_value = {"user_id": 8, "type": "EXPENSE"}

        with self.assertRaises(HTTPException) as raised:
            self.service.create(7, self.payload)

        self.assertEqual(raised.exception.status_code, 403)
        self.repo.create_transaction.assert_not_called()

    @patch("app.services.transaction_service.category_repo.get_category_by_id")
    def test_allows_default_category_of_matching_type(self, get_category):
        get_category.return_value = {"user_id": None, "type": "EXPENSE"}

        self.service.create(7, self.payload)

        self.repo.create_transaction.assert_called_once_with(7, self.payload)


class TransactionImportTests(TestCase):
    @patch("app.services.ingestion_service.category_repo.get_categories_for_user", return_value=[])
    @patch("app.services.ingestion_service.TransactionRepository")
    def test_import_uses_repository_record_method(self, repository_class, _get_categories):
        connection = Mock()
        file = UploadFile(
            filename="transactions.csv",
            file=BytesIO(b"transaction_date,amount,type\n2026-08-17,25,EXPENSE\n"),
        )

        result = import_transactions_from_file(
            connection,
            {"id": 7},
            file,
            b"transaction_date,amount,type\n2026-08-17,25,EXPENSE\n",
        )

        self.assertEqual(result["imported_count"], 1)
        self.assertEqual(result["skipped_count"], 0)
        repository_class.return_value.create_transaction_record.assert_called_once()


class TransactionRepositoryTests(TestCase):
    def test_export_query_applies_user_type_and_date_filters(self):
        cursor = Mock()
        cursor.__enter__ = Mock(return_value=cursor)
        cursor.__exit__ = Mock(return_value=False)
        cursor.fetchall.return_value = []
        connection = Mock()
        connection.cursor.return_value = cursor

        TransactionRepository(connection).get_transactions_by_user(
            7,
            tx_type="EXPENSE",
            start_date=date(2026, 1, 1),
            end_date=date(2026, 12, 31),
        )

        query, params = cursor.execute.call_args.args
        self.assertIn("t.user_id = %s", query)
        self.assertIn("t.type = %s", query)
        self.assertEqual(params, (7, "EXPENSE", date(2026, 1, 1), date(2026, 12, 31)))

    def test_transaction_list_returns_newest_rows_first(self):
        cursor = Mock()
        cursor.__enter__ = Mock(return_value=cursor)
        cursor.__exit__ = Mock(return_value=False)
        cursor.fetchall.return_value = []
        connection = Mock()
        connection.cursor.return_value = cursor

        TransactionRepository(connection).get_transactions(7, skip=0, limit=6)

        query, params = cursor.execute.call_args.args
        self.assertIn("ORDER BY transaction_date DESC, id DESC", query)
        self.assertTrue(query.index("ORDER BY") < query.index("LIMIT"))
        self.assertEqual(params, (7, 6, 0))

    def test_transaction_list_applies_tx_type_filter(self):
        cursor = Mock()
        cursor.__enter__ = Mock(return_value=cursor)
        cursor.__exit__ = Mock(return_value=False)
        cursor.fetchall.return_value = []
        connection = Mock()
        connection.cursor.return_value = cursor

        TransactionRepository(connection).get_transactions(7, tx_type="EXPENSE")

        query, params = cursor.execute.call_args.args
        self.assertIn("AND type = %s", query)
        self.assertEqual(params, (7, "EXPENSE", 20, 0))


class IngestionAmountParsingTests(TestCase):
    def test_parses_thousand_separators_and_currencies(self):
        self.assertEqual(_parse_amount("100,000"), 100000.0)
        self.assertEqual(_parse_amount("1.000.000 đ"), 1000000.0)
        self.assertEqual(_parse_amount("1.250.000,50 VNĐ"), 1250000.5)
        self.assertEqual(_parse_amount("1,250,000.75"), 1250000.75)
        self.assertEqual(_parse_amount("250,5"), 250.5)


class BudgetUpdateTests(TestCase):
    @patch("app.services.budget_service.budget_repo.get_budget_by_id")
    @patch("app.services.budget_service.budget_repo.exists_duplicate_budget", return_value=False)
    @patch("app.services.budget_service.budget_repo.update_budget")
    def test_allows_clearing_category_id_to_none(self, mock_update, _mock_dup, mock_get):
        existing = {
            "id": 10,
            "user_id": 7,
            "category_id": 3,
            "amount_limit": 500000,
            "month": 12,
            "year": 2026,
        }
        updated = {**existing, "category_id": None}
        mock_get.side_effect = [existing, updated]

        result = update_budget(
            conn=Mock(),
            current_user={"id": 7},
            budget_id=10,
            category_id=None,
            amount_limit=None,
            month=None,
            year=None,
            category_id_provided=True,
        )

        self.assertIsNone(result["category_id"])
        mock_update.assert_called_once_with(mock_update.call_args.args[0], 10, 7, None, 500000.0, 12, 2026)
