DO $$
DECLARE f text; d text;
BEGIN
  FOREACH f IN ARRAY ARRAY['public.save_product(uuid,timestamptz,jsonb)','public.save_product_translations(uuid,timestamptz,jsonb,boolean)','public.save_pricing_rule(uuid,timestamptz,text,text,text,numeric,numeric,text,numeric,text,integer,boolean,boolean)','public.correct_import_row(uuid,timestamptz,jsonb)','public.decide_import_rows(uuid,uuid[],text,text)','public.apply_ai_translation(uuid,text,text,text)','public.decide_pricing_proposals(uuid[],boolean)'] LOOP
    d := pg_get_functiondef(f::regprocedure);
    d := replace(replace(d,'updated_at=now()','updated_at=clock_timestamp()'),'updated_at = now()','updated_at = clock_timestamp()');
    EXECUTE d;
  END LOOP;
END $$;