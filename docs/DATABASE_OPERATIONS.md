# DevHire Database Operations

## Infrastructure

- PostgreSQL 15 for local development.
- Prisma ORM with PostgreSQL driver adapter.
- Configurable connection pooling.
- Verified TLS required for production API connections.
- Graceful HTTP, Socket.IO and Prisma shutdown.

## Connection Defaults

- Maximum connections per API instance: 10.
- Idle connection timeout: 30 seconds.
- Connection timeout: 10 seconds.
- Shutdown deadline: 15 seconds.

Adjust connection limits according to the production
database provider and number of API instances.

## Database Commands

Run these commands from the backend directory.

| Command | Purpose |
| --- | --- |
| npm run db:backup | Create local database backup |
| npm run db:restore | Restore latest backup into isolated database |
| npm run db:backup:prune | Preview backup retention |
| npm run db:backup:prune -- --apply | Apply retention policy |
| npm run db:migrate:status | Inspect migration status |
| npm run db:migrate:deploy | Apply pending migrations |

## Local Backups

Backups are stored outside the Git repository:

    ~/.devhire-backups/postgresql/

Each backup consists of:

- A compressed PostgreSQL custom-format archive.
- A SHA-256 checksum file.

Backups contain confidential information and must never
be committed to Git or shared publicly.

Local archives are not encrypted by the backup script.
Restrict filesystem access and use encrypted storage.

## Backup Retention

Initial retention policy:

- All completed backups from the last 7 days.
- One backup per weekly bucket within 28 days.
- One backup per monthly bucket within 92 days.
- At least the three newest completed backups, if available.

Retention defaults to preview mode.

Before applying retention, verify the retained archives
and confirm that a recent recovery test has succeeded.

Never prune backups after a failed backup operation.
Do not run backup, restoration and pruning concurrently.

## Recovery Procedure

1. Identify the required backup.
2. Verify its SHA-256 checksum.
3. Validate the PostgreSQL archive.
4. Restore into a newly created recovery database.
5. Verify schema, migrations and critical records.
6. Validate application compatibility in isolation.
7. Remove the temporary database when no longer needed.

The current restoration script is local-only and selects
the latest completed backup automatically.

Never overwrite the active production database directly.

## Production Migration Procedure

1. Review pending migrations.
2. Confirm application and schema compatibility.
3. Create and verify a database backup.
4. Confirm a recovery plan is available.
5. Apply migrations using prisma migrate deploy.
6. Deploy the compatible application version.
7. Verify API health and critical functionality.

Never use prisma migrate reset in production.

Configure a direct, TLS-verified database connection
for production migration and backup operations.

Do not assume the Prisma CLI inherits the API adapter's
TLS settings.

Database migrations are not automatically reversible.
Prefer backward-compatible migrations and forward fixes.

## Production Backup Strategy

Initial recovery point objective: 24 hours.

This is a target, not a guaranteed recovery window.

Before launch:

- Configure managed PostgreSQL automated backups.
- Enable point-in-time recovery where supported.
- Configure encrypted off-site backup storage.
- Schedule daily backups and failure alerts.
- Validate backup integrity before automated pruning.
- Perform a production-like recovery exercise.
- Establish and measure a recovery time objective.
- Configure separate backups for uploaded CV files.
- Securely preserve MFA encryption keys.
- Revoke restored authentication sessions and tokens
  before reopening service after disaster recovery.
- Reconcile restored database records with object storage.

## Verification Record

2026-12-26:

- Local PostgreSQL connection verified.
- Connection pool configuration verified.
- First database backup completed successfully.
- Archive size: 75914 bytes.
- Archive structure and SHA-256 verification passed.
- Isolated database restoration completed successfully.
- Users, jobs and applications tables accessible.
- Retention preview preserved the completed backup.
- Temporary recovery database removed successfully.

## Outstanding Deployment Tasks

- Cloud database provisioning.
- Production TLS and migration connection verification.
- Encrypted off-site backup automation.
- Production backup retention and monitoring.
- Runtime graceful shutdown verification.
- Production-like disaster recovery exercise.
