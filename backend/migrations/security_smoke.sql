-- Run with psql -v ON_ERROR_STOP=1 as a test superuser after 001_medallion.sql.
-- The whole test rolls back. Never run against production user data.
BEGIN;
SET LOCAL ROLE fp_ingest;
SET LOCAL finpath.user_id = '11111111-1111-4111-8111-111111111111';
INSERT INTO bronze.ingest_event(id,user_id,source,source_event_key,parsed_payload,parser_version,payload_sha256)
VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111',
        'test','event-a','{"amount":100,"direction":"out","occurred_at":"2023-01-01T00:00:00Z","parse_confidence":1}','test',repeat('a',64));
INSERT INTO silver.transaction_event(id,user_id,bronze_event_id,amount_minor,currency_code,direction,occurred_at,source,parse_confidence)
VALUES ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','11111111-1111-4111-8111-111111111111',
        'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',100,'TEST','out',now(),'test',1);
SET LOCAL finpath.user_id = '22222222-2222-4222-8222-222222222222';
INSERT INTO bronze.ingest_event(id,user_id,source,source_event_key,parsed_payload,parser_version,payload_sha256)
VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','22222222-2222-4222-8222-222222222222',
        'test','event-b','{"amount":200,"direction":"in","occurred_at":"2023-01-01T00:00:00Z","parse_confidence":1}','test',repeat('b',64));
INSERT INTO silver.transaction_event(id,user_id,bronze_event_id,amount_minor,currency_code,direction,occurred_at,source,parse_confidence)
VALUES ('dddddddd-dddd-4ddd-8ddd-dddddddddddd','22222222-2222-4222-8222-222222222222',
        'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',200,'TEST','in',now(),'test',1);
DO $$ BEGIN
  BEGIN
    INSERT INTO silver.transaction_event(id,user_id,bronze_event_id,amount_minor,currency_code,direction,occurred_at,source,parse_confidence)
    VALUES ('99999999-9999-4999-8999-999999999999','22222222-2222-4222-8222-222222222222',
            'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',200,'TEST','in',now(),'test',1);
    RAISE EXCEPTION 'cross-user Bronze reference was accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
END $$;

SET LOCAL ROLE fp_user_api;
SET LOCAL finpath.user_id = '';
DO $$ BEGIN
  IF (SELECT count(*) FROM silver.transaction_event) <> 0 THEN
    RAISE EXCEPTION 'missing identity was not denied';
  END IF;
END $$;
SET LOCAL finpath.user_id = '11111111-1111-4111-8111-111111111111';
DO $$ BEGIN
  IF (SELECT count(*) FROM silver.transaction_event) <> 1 THEN
    RAISE EXCEPTION 'RLS user isolation failed';
  END IF;
  IF has_table_privilege(current_user,'bronze.ingest_event','SELECT') THEN
    RAISE EXCEPTION 'user API can read Bronze';
  END IF;
  IF has_table_privilege(current_user,'gold.snapshot','SELECT') THEN
    RAISE EXCEPTION 'user API can read Gold';
  END IF;
END $$;

SET LOCAL ROLE fp_gold_builder;
INSERT INTO gold.definition(id,owner_admin_id,kind,question,semantic_plan,template_id,template_version,prompt_version,knowledge_version)
VALUES ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee','33333333-3333-4333-8333-333333333333',
        'dynamic','test','{}','recovery_distribution_v1','v1','v1','v1'),
       ('ffffffff-ffff-4fff-8fff-ffffffffffff','44444444-4444-4444-8444-444444444444',
        'dynamic','other','{}','recovery_distribution_v1','v1','v1','v1');
INSERT INTO gold.snapshot(definition_id,source_revision,built_at,expires_at,status,payload)
VALUES ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',0,now(),now()+interval '1 hour','suppressed','{"status":"suppressed"}'),
       ('ffffffff-ffff-4fff-8fff-ffffffffffff',0,now(),now()+interval '1 hour','suppressed','{"status":"suppressed"}');

SET LOCAL ROLE fp_admin_reader;
SET LOCAL finpath.admin_id = '33333333-3333-4333-8333-333333333333';
DO $$ BEGIN
  IF (SELECT count(*) FROM gold.definition) <> 1 OR (SELECT count(*) FROM gold.snapshot) <> 1 THEN
    RAISE EXCEPTION 'Gold admin isolation failed';
  END IF;
  IF has_schema_privilege(current_user,'silver','USAGE') OR
     has_schema_privilege(current_user,'bronze','USAGE') THEN
    RAISE EXCEPTION 'admin can access Bronze or Silver schema';
  END IF;
  IF has_table_privilege(current_user,'gold.definition','INSERT') THEN
    RAISE EXCEPTION 'admin can modify Gold definition';
  END IF;
END $$;
ROLLBACK;
