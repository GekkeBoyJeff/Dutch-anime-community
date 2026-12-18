CREATE TABLE private.rate_limit_key (
  id  boolean DEFAULT true NOT NULL,
  key bytea   DEFAULT extensions.gen_random_bytes(32) NOT NULL
);

ALTER TABLE private.rate_limit_key
  ADD CONSTRAINT rate_limit_key_id_check CHECK (id);

ALTER TABLE private.rate_limit_key
  ADD CONSTRAINT rate_limit_key_pkey PRIMARY KEY (id);