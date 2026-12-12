DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM projects GROUP BY lower(trim(name)) HAVING count(*) > 1)
        OR EXISTS (SELECT 1 FROM criteria_templates GROUP BY lower(trim(name)) HAVING count(*) > 1)
        OR EXISTS (SELECT 1 FROM buildings GROUP BY project_id, lower(trim(name)) HAVING count(*) > 1)
        OR EXISTS (SELECT 1 FROM floors GROUP BY building_id, lower(trim(name)) HAVING count(*) > 1)
        OR EXISTS (SELECT 1 FROM rooms GROUP BY floor_id, lower(trim(name)) HAVING count(*) > 1)
        OR EXISTS (SELECT 1 FROM ventilation_systems GROUP BY project_id, lower(trim(name)) HAVING count(*) > 1)
    THEN
        RAISE EXCEPTION 'Duplicate names exist. Rename duplicates within their parent before applying migration V9; no data was changed.';
    END IF;
END $$;

CREATE UNIQUE INDEX uq_projects_normalized_name ON projects (lower(trim(name)));
CREATE UNIQUE INDEX uq_criteria_templates_normalized_name ON criteria_templates (lower(trim(name)));
CREATE UNIQUE INDEX uq_buildings_parent_normalized_name ON buildings (project_id, lower(trim(name)));
CREATE UNIQUE INDEX uq_floors_parent_normalized_name ON floors (building_id, lower(trim(name)));
CREATE UNIQUE INDEX uq_rooms_parent_normalized_name ON rooms (floor_id, lower(trim(name)));
CREATE UNIQUE INDEX uq_ventilation_systems_parent_normalized_name ON ventilation_systems (project_id, lower(trim(name)));
