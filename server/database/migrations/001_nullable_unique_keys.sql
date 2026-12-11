-- One-time migration for databases created with the previous schema.
-- Check for duplicate groups first; resolve them without deleting data before
-- applying this migration if either query returns rows.
-- SELECT name, type, COUNT(*) FROM categories
-- WHERE user_id IS NULL GROUP BY name, type HAVING COUNT(*) > 1;
-- SELECT user_id, month, year, COUNT(*) FROM budgets
-- WHERE category_id IS NULL
-- GROUP BY user_id, month, year HAVING COUNT(*) > 1;

ALTER TABLE categories
    DROP INDEX uq_cate_user_name_type,
    ADD COLUMN user_id_key INT GENERATED ALWAYS AS (COALESCE(user_id, 0)) STORED,
    ADD UNIQUE KEY uq_cate_user_name_type (user_id_key, name, type);

ALTER TABLE budgets
    DROP INDEX uq_budget_user_cat_period,
    ADD COLUMN category_id_key INT GENERATED ALWAYS AS (COALESCE(category_id, 0)) STORED,
    ADD UNIQUE KEY uq_budget_user_cat_period (user_id, category_id_key, month, year);
