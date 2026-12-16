CREATE TABLE IF NOT EXISTS annonces (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  titre text NOT NULL CHECK (titre ~ '[^[:space:]]'),
  description text NOT NULL CHECK (description ~ '[^[:space:]]'),
  type text NOT NULL CHECK (type IN ('Troc', 'Don')),
  auteur text NOT NULL CHECK (auteur ~ '[^[:space:]]'),
  publiee_le timestamptz NOT NULL DEFAULT now()
);
