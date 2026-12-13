CREATE TABLE app_users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(100) NOT NULL
);

CREATE UNIQUE INDEX uq_app_users_normalized_email ON app_users (lower(trim(email)));

ALTER TABLE projects ADD COLUMN owner_id BIGINT NOT NULL REFERENCES app_users (id);
ALTER TABLE criteria_templates ADD COLUMN owner_id BIGINT NOT NULL REFERENCES app_users (id);

-- Names only need to be unique within one user's own data.
DROP INDEX uq_projects_normalized_name;
DROP INDEX uq_criteria_templates_normalized_name;
CREATE UNIQUE INDEX uq_projects_owner_normalized_name ON projects (owner_id, lower(trim(name)));
CREATE UNIQUE INDEX uq_criteria_templates_owner_normalized_name ON criteria_templates (owner_id, lower(trim(name)));
