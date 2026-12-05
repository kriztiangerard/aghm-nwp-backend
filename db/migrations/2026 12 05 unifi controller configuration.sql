-- C2: UniFi standalone controller configuration.
-- Run after the vendor and controller schema migrations.
-- Software license is free; host and operating costs excluded.
-- Capacity values are derived planning limits.

BEGIN;

DO $$
DECLARE
    controller_id INTEGER;
    controller_capability_id INTEGER;
BEGIN
    PERFORM 1
    FROM vendor
    WHERE vendor_id = 3
      AND name = 'Ubiquiti UniFi'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Expected UniFi vendor not found';
    END IF;

    SELECT capability_id
    INTO STRICT controller_capability_id
    FROM capability
    WHERE capability_desc = 'controller';

    INSERT INTO device (
        vendor_id,
        sku,
        name,
        description,
        price,
        price_updated_at,
        is_rack_mountable,
        u_height,
        lifecycle_status,
        eos_date,
        eol_date,
        product_line_id
    )
    VALUES (
        3,
        'UniFiOSServer',
        'UniFi OS Server',
        'License-free self-hosted UniFi management software. Derived planning profile for up to 100 managed devices, with two gateway slots and a combined allowance of 98 APs and switches. These allocations are planning constraints, not manufacturer-certified individual limits. Requires a compatible continuously running host with 4 CPU cores, 4 GB RAM, 2 GB swap and 50 GB storage. Host acquisition, maintenance and operating costs are excluded.',
        0,
        CURRENT_TIMESTAMP,
        FALSE,
        0,
        'active',
        NULL,
        NULL,
        NULL
    )
    ON CONFLICT (vendor_id, sku) DO NOTHING;

    SELECT device_id
    INTO STRICT controller_id
    FROM device
    WHERE vendor_id = 3
      AND sku = 'UniFiOSServer'
    FOR UPDATE;

    INSERT INTO controller_specifications (
        device_id,
        controller_type,
        max_managed_aps,
        max_managed_switches,
        max_managed_gateways,
        max_managed_aps_and_switches
    )
    VALUES (
        controller_id,
        'software',
        98,
        98,
        2,
        98
    )
    ON CONFLICT (device_id) DO NOTHING;

    IF NOT EXISTS (
        SELECT 1
        FROM controller_specifications
        WHERE device_id = controller_id
          AND controller_type = 'software'
          AND max_managed_aps = 98
          AND max_managed_switches = 98
          AND max_managed_gateways = 2
          AND max_managed_aps_and_switches =
              98
    ) THEN
        RAISE EXCEPTION 'Unexpected controller specifications';
    END IF;

    INSERT INTO device_capability (
        device_id,
        capability_id
    )
    VALUES (
        controller_id,
        controller_capability_id
    )
    ON CONFLICT (device_id, capability_id) DO NOTHING;

    -- Register the free software license as a manual price.
    INSERT INTO pricing (
        device_id,
        distributor_id,
        source_id,
        price,
        last_updated,
        is_stale,
        consecutive_failure_count,
        needs_manual_review
    )
    VALUES (
        controller_id,
        (SELECT distributor_id FROM distributor
         WHERE name = 'Manual (market estimate)'),
        NULL,
        0,
        CURRENT_TIMESTAMP,
        FALSE,
        0,
        FALSE
    )
    ON CONFLICT (device_id, distributor_id) DO NOTHING;

    UPDATE vendor
    SET need_controller = TRUE
    WHERE vendor_id = 3
      AND name = 'Ubiquiti UniFi';
END
$$;

COMMIT;
