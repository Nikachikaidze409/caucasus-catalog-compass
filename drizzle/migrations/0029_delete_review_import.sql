CREATE OR REPLACE FUNCTION public.delete_supplier_import(_job uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _status text; _expires timestamptz;
BEGIN
  PERFORM public.require_admin();
  SELECT status, staging_expires_at INTO _status, _expires FROM supplier_import_jobs WHERE id=_job FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Import not found'; END IF;
  IF _status NOT IN ('review','staging') THEN RAISE EXCEPTION 'Only imports that are still in review can be deleted'; END IF;
  IF _status='staging' AND _expires IS NOT NULL AND _expires > now() THEN RAISE EXCEPTION 'This import is still uploading; try again later'; END IF;
  IF EXISTS (SELECT 1 FROM supplier_import_history WHERE job_id=_job) OR EXISTS (SELECT 1 FROM supplier_products WHERE last_import_job_id=_job) THEN RAISE EXCEPTION 'Only imports that are still in review can be deleted'; END IF;
  DELETE FROM supplier_import_jobs WHERE id=_job;
END $$;
REVOKE ALL ON FUNCTION public.delete_supplier_import(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_supplier_import(uuid) TO authenticated, service_role;