-- ============================================================
-- Migration: remove quota limits and reset dates for Premium users
-- ============================================================
--
-- Background:
--   1. `increment_quota` and `decrement_quota` previously updated
--      `user_quotas` unconditionally, writing `*_reset_at = CURRENT_DATE`
--      even for users with `profiles.is_premium = true`.
--   2. Enabling `is_premium = true` on `profiles` left existing
--      `*_reset_at` dates populated in `user_quotas`.
--
-- What this migration does:
--   - Updates `check_quota`, `increment_quota`, and `decrement_quota`
--     to immediately bypass quota tracking/limits for Premium users.
--   - Adds a trigger on `profiles` so toggling `is_premium` automatically
--     clears `*_reset_at` dates when Premium is enabled and restores them
--     when downgraded back to Free.
--   - Cleans up existing `user_quotas` rows for current Premium users.

BEGIN;

CREATE OR REPLACE FUNCTION "public"."check_quota"("p_user_id" "uuid", "p_resource" "text") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_quota user_quotas;
  v_is_premium BOOLEAN;
  v_current_count INTEGER;
  v_reset_date DATE;
BEGIN
  SELECT COALESCE(is_premium, false) INTO v_is_premium
  FROM public.profiles
  WHERE user_id = p_user_id;

  IF v_is_premium THEN
    RETURN TRUE;
  END IF;

  SELECT * INTO v_quota FROM public.user_quotas WHERE user_id = p_user_id;

  IF v_quota IS NULL THEN
    RETURN TRUE; -- Allow if quota record doesn't exist yet
  END IF;

  CASE p_resource
    WHEN 'expense' THEN
      v_current_count := v_quota.expenses_count;
      v_reset_date := v_quota.expenses_reset_at;
    WHEN 'income' THEN
      v_current_count := v_quota.incomes_count;
      v_reset_date := v_quota.incomes_reset_at;
    WHEN 'task' THEN
      v_current_count := v_quota.tasks_count;
      v_reset_date := v_quota.tasks_reset_at;
    WHEN 'bookmark' THEN
      v_current_count := v_quota.bookmarks_count;
      v_reset_date := v_quota.bookmarks_reset_at;
  END CASE;

  -- Reset if no reset date or new month/day
  IF v_reset_date IS NULL OR v_reset_date < CURRENT_DATE THEN
    RETURN TRUE;
  END IF;

  CASE p_resource
    WHEN 'expense' THEN RETURN v_current_count < 15;
    WHEN 'income' THEN RETURN v_current_count < 15;
    WHEN 'task' THEN RETURN v_current_count < 30;
    WHEN 'bookmark' THEN RETURN v_current_count < 10;
  END CASE;

  RETURN FALSE;
END;
$$;

CREATE OR REPLACE FUNCTION "public"."increment_quota"("p_user_id" "uuid", "p_resource" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_is_premium BOOLEAN;
  v_reset_date DATE;
BEGIN
  SELECT COALESCE(is_premium, false) INTO v_is_premium
  FROM public.profiles
  WHERE user_id = p_user_id;

  IF v_is_premium THEN
    RETURN;
  END IF;

  v_reset_date := CURRENT_DATE;

  CASE p_resource
    WHEN 'expense' THEN
      UPDATE public.user_quotas
      SET expenses_count = expenses_count + 1,
          expenses_reset_at = v_reset_date,
          updated_at = NOW()
      WHERE user_id = p_user_id;

    WHEN 'income' THEN
      UPDATE public.user_quotas
      SET incomes_count = incomes_count + 1,
          incomes_reset_at = v_reset_date,
          updated_at = NOW()
      WHERE user_id = p_user_id;

    WHEN 'task' THEN
      UPDATE public.user_quotas
      SET tasks_count = tasks_count + 1,
          tasks_reset_at = v_reset_date,
          updated_at = NOW()
      WHERE user_id = p_user_id;

    WHEN 'bookmark' THEN
      UPDATE public.user_quotas
      SET bookmarks_count = bookmarks_count + 1,
          bookmarks_reset_at = v_reset_date,
          updated_at = NOW()
      WHERE user_id = p_user_id;
  END CASE;
END;
$$;

CREATE OR REPLACE FUNCTION "public"."decrement_quota"("p_user_id" "uuid", "p_resource" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_is_premium BOOLEAN;
  v_reset_date DATE;
BEGIN
  SELECT COALESCE(is_premium, false) INTO v_is_premium
  FROM public.profiles
  WHERE user_id = p_user_id;

  IF v_is_premium THEN
    RETURN;
  END IF;

  v_reset_date := CURRENT_DATE;

  CASE p_resource
    WHEN 'expense' THEN
      UPDATE public.user_quotas
      SET expenses_count = GREATEST(0, expenses_count - 1),
          expenses_reset_at = v_reset_date,
          updated_at = NOW()
      WHERE user_id = p_user_id;

    WHEN 'income' THEN
      UPDATE public.user_quotas
      SET incomes_count = GREATEST(0, incomes_count - 1),
          incomes_reset_at = v_reset_date,
          updated_at = NOW()
      WHERE user_id = p_user_id;

    WHEN 'task' THEN
      UPDATE public.user_quotas
      SET tasks_count = GREATEST(0, tasks_count - 1),
          tasks_reset_at = v_reset_date,
          updated_at = NOW()
      WHERE user_id = p_user_id;

    WHEN 'bookmark' THEN
      UPDATE public.user_quotas
      SET bookmarks_count = GREATEST(0, bookmarks_count - 1),
          bookmarks_reset_at = v_reset_date,
          updated_at = NOW()
      WHERE user_id = p_user_id;
  END CASE;
END;
$$;

CREATE OR REPLACE FUNCTION "public"."sync_user_quota_on_premium_change"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  IF COALESCE(NEW.is_premium, false) THEN
    UPDATE public.user_quotas
    SET expenses_reset_at = NULL,
        incomes_reset_at = NULL,
        tasks_reset_at = NULL,
        bookmarks_reset_at = NULL,
        updated_at = NOW()
    WHERE user_id = NEW.user_id;
  ELSIF TG_OP = 'UPDATE' AND COALESCE(OLD.is_premium, false) THEN
    UPDATE public.user_quotas
    SET expenses_reset_at = COALESCE(expenses_reset_at, CURRENT_DATE),
        incomes_reset_at = COALESCE(incomes_reset_at, CURRENT_DATE),
        tasks_reset_at = COALESCE(tasks_reset_at, CURRENT_DATE),
        bookmarks_reset_at = COALESCE(bookmarks_reset_at, CURRENT_DATE),
        updated_at = NOW()
    WHERE user_id = NEW.user_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS "sync_user_quota_on_premium_change" ON "public"."profiles";

CREATE TRIGGER "sync_user_quota_on_premium_change"
  AFTER INSERT OR UPDATE OF "is_premium" ON "public"."profiles"
  FOR EACH ROW
  EXECUTE FUNCTION "public"."sync_user_quota_on_premium_change"();

-- Clean up existing quota reset dates for users who are already Premium
UPDATE public.user_quotas uq
SET expenses_reset_at = NULL,
    incomes_reset_at = NULL,
    tasks_reset_at = NULL,
    bookmarks_reset_at = NULL,
    updated_at = NOW()
FROM public.profiles p
WHERE uq.user_id = p.user_id
  AND p.is_premium = true;

COMMIT;
