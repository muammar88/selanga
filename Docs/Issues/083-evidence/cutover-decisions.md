# Issue 083 - Decisions required before cutover

The migration owner has confirmed the TARGET and selected Cloudflare Tunnel.
TARGET storage was expanded from 20.28 GB to 96 GB, and the online filesystem
resize preserved all existing applications. The dedicated token is installed
and the connector registers four Cloudflare edge connections. Its local
catch-all origin is `http://127.0.0.1:8090`; Nginx routes by the original Host.

The following decisions remain before cutover:

1. Provide the agreed maintenance window, maximum downtime, rollback decision
   deadline, and retention period for SOURCE/backup copies.
2. Provide authorized non-production test tenants/accounts and state whether a
   reversible write test and one controlled APK build are allowed. External
   messaging/billing tests remain prohibited unless separately controlled.
3. Identify owners/access for DNS, Docker registry, GitHub
   Actions secrets, and private backup storage.

The TARGET remains isolated on loopback ports 3001/8089. DNS still points to
SOURCE. Do not switch DNS or CI until the maintenance and test decisions are
complete and the final consistent restore passes.
