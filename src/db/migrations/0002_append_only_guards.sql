-- Append-only guards (master spec §9.2: audit/history records are immutable).
CREATE OR REPLACE FUNCTION kastoo_forbid_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'table % is append-only', TG_TABLE_NAME USING ERRCODE = 'insufficient_privilege';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER audit_logs_append_only BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION kastoo_forbid_mutation();
--> statement-breakpoint
CREATE TRIGGER talent_profile_status_history_append_only BEFORE UPDATE OR DELETE ON talent_profile_status_history
  FOR EACH ROW EXECUTE FUNCTION kastoo_forbid_mutation();
--> statement-breakpoint
CREATE TRIGGER organization_status_history_append_only BEFORE UPDATE OR DELETE ON organization_status_history
  FOR EACH ROW EXECUTE FUNCTION kastoo_forbid_mutation();
