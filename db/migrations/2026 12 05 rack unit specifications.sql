-- D6: Correct inconsistent rack-unit specifications.
-- R8R46A and ER706WP-4G use a minimum 1U planning allocation.
-- Actual installation clearance and accessories require verification.
-- Existing device specifications and pricing are preserved.

BEGIN;

DO $$
DECLARE
    matched_count INTEGER;
BEGIN
    SELECT COUNT(*)
    INTO matched_count
    FROM device
    WHERE (
        (vendor_id = 1 AND sku IN (
            'S0G34A',
            'R8R46A',
            'R8R48A',
            'JL811A',
            'JL812A',
            'JL813A',
            'JL814A',
            'JL815A'
        ))
        OR
        (vendor_id = 2 AND sku = 'ER706WP-4G')
    )
    AND is_rack_mountable = TRUE
    AND u_height IN (0, 1);

    IF matched_count <> 9 THEN
        RAISE EXCEPTION
            'Expected 9 compatible rack-mount records, found %',
            matched_count;
    END IF;

    UPDATE device
    SET u_height = 1
    WHERE (
        (vendor_id = 1 AND sku IN (
            'S0G34A',
            'R8R46A',
            'R8R48A',
            'JL811A',
            'JL812A',
            'JL813A',
            'JL814A',
            'JL815A'
        ))
        OR
        (vendor_id = 2 AND sku = 'ER706WP-4G')
    )
    AND is_rack_mountable = TRUE
    AND u_height = 0;
END;
$$;

COMMIT;
