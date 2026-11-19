-- Keep legacy rows untouched while enforcing the invariant for every future
-- INSERT and UPDATE. Existing data can be audited before a separate VALIDATE.
ALTER TABLE "TahunAjaran"
ADD CONSTRAINT "TahunAjaran_date_range_check"
CHECK ("end_date" >= "start_date") NOT VALID;
