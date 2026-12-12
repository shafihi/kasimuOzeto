-- Adds stable criterion identities and per-room COMPARE selection.

ALTER TABLE criteria_template_criteria
    ADD COLUMN criterion_id UUID;

UPDATE criteria_template_criteria
SET criterion_id = gen_random_uuid()
WHERE criterion_id IS NULL;

ALTER TABLE criteria_template_criteria
    ALTER COLUMN criterion_id SET NOT NULL;

ALTER TABLE criteria_template_criteria
    ADD CONSTRAINT uq_criteria_template_criterion_id
        UNIQUE (template_id, criterion_id);

ALTER TABLE room_criteria_override_criteria
    ADD COLUMN criterion_id UUID;

UPDATE room_criteria_override_criteria
SET criterion_id = gen_random_uuid()
WHERE criterion_id IS NULL;

ALTER TABLE room_criteria_override_criteria
    ALTER COLUMN criterion_id SET NOT NULL;

ALTER TABLE room_criteria_override_criteria
    ADD CONSTRAINT uq_room_criteria_override_criterion_id
        UNIQUE (room_id, criterion_id);

ALTER TABLE rooms
    ADD COLUMN selected_criterion_id UUID;
