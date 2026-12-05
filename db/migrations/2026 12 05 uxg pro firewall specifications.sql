-- D5-A: Restore verified UXG-Pro firewall specifications.
-- IDS/IPS throughput: 3.5 Gbps.
-- Unverified routing and firewall-only throughput remain unknown.
-- Existing gateway specifications and pricing are preserved.

BEGIN;

DO $$
DECLARE
    target_device_id INTEGER;
    firewall_capability_id INTEGER;
BEGIN
    SELECT device_id
    INTO STRICT target_device_id
    FROM device
    WHERE vendor_id = 3
      AND sku = 'UXG-Pro'
    FOR UPDATE;

    SELECT capability_id
    INTO STRICT firewall_capability_id
    FROM capability
    WHERE capability_desc = 'firewall';

    INSERT INTO firewall_specifications (
        device_id,
        idps_throughput_mbps
    )
    VALUES (
        target_device_id,
        3500
    )
    ON CONFLICT (device_id) DO NOTHING;

    IF NOT EXISTS (
        SELECT 1
        FROM firewall_specifications
        WHERE device_id = target_device_id
          AND idps_throughput_mbps = 3500
    ) THEN
        RAISE EXCEPTION 'Unexpected UXG-Pro IDS/IPS specification';
    END IF;

    INSERT INTO device_capability (
        device_id,
        capability_id
    )
    VALUES (
        target_device_id,
        firewall_capability_id
    )
    ON CONFLICT (device_id, capability_id) DO NOTHING;
END;
$$;

COMMIT;
