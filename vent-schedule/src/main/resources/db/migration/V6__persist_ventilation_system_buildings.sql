-- Stores direct building memberships for ventilation systems.

CREATE TABLE ventilation_system_buildings (
    ventilation_system_id BIGINT NOT NULL
        REFERENCES ventilation_systems(id) ON DELETE CASCADE,
    building_id BIGINT NOT NULL
        REFERENCES buildings(id) ON DELETE CASCADE,
    PRIMARY KEY (ventilation_system_id, building_id)
);