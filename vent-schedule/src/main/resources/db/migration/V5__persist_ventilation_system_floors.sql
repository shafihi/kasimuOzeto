-- Stores direct floor memberships for ventilation systems.

CREATE TABLE ventilation_system_floors (
    ventilation_system_id BIGINT NOT NULL
        REFERENCES ventilation_systems(id) ON DELETE CASCADE,
    floor_id BIGINT NOT NULL
        REFERENCES floors(id) ON DELETE CASCADE,
    PRIMARY KEY (ventilation_system_id, floor_id)
);