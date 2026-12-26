-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE SCHEMA private AUTHORIZATION postgres;

COMMENT ON SCHEMA private IS 'The helpers of the policies and triggers, and the tables no client may reach. It is not one of the schemas the Data API exposes, so nobody calls a function here over HTTP; authenticated and service_role have USAGE only so their policies and functions can call the helpers from inside the database, and anon has none.';

GRANT USAGE ON SCHEMA private TO authenticated;

GRANT USAGE ON SCHEMA private TO service_role;