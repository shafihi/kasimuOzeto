ALTER TABLE rooms ALTER COLUMN area_m2 DROP NOT NULL;
ALTER TABLE rooms ALTER COLUMN height_m DROP NOT NULL;

ALTER TABLE rooms ADD CONSTRAINT ck_rooms_volume_definition
    CHECK (explicit_volume_m3 IS NOT NULL OR (area_m2 IS NOT NULL AND height_m IS NOT NULL));
