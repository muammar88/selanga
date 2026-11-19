param(
  [Parameter(Mandatory = $true)]
  [string]$TestDatabaseUrl
)

$ErrorActionPreference = 'Stop'
$uri = [Uri]$TestDatabaseUrl
$databaseName = $uri.AbsolutePath.Trim('/')

if (
  $uri.Scheme -notin @('postgres', 'postgresql') -or
  $databaseName -notmatch '(test|integration|issue[-_]?015)'
) {
  throw 'TestDatabaseUrl must point to an isolated PostgreSQL test database.'
}

$env:DATABASE_URL = $TestDatabaseUrl
$backendRoot = Split-Path -Parent $PSScriptRoot
$schemaPath = Join-Path $backendRoot 'prisma/schema.prisma'
$migrationsRoot = Join-Path $backendRoot 'prisma/migrations'
$newMigrationName = '20261119190000_add_presensi_evaluation'

Push-Location $backendRoot
try {
  $oldMigrations = Get-ChildItem $migrationsRoot -Directory |
    Where-Object { $_.Name -ne $newMigrationName } |
    Sort-Object Name

  foreach ($migration in $oldMigrations) {
    & npx.cmd prisma db execute --schema $schemaPath --file (Join-Path $migration.FullName 'migration.sql')
    if ($LASTEXITCODE -ne 0) {
      throw "Failed to apply pre-existing migration $($migration.Name)."
    }
  }

  & npx.cmd prisma db execute --schema $schemaPath --file (Join-Path $PSScriptRoot 'fixtures/issue015-legacy-presensi.sql')
  if ($LASTEXITCODE -ne 0) {
    throw 'Failed to insert the pre-migration legacy attendance fixture.'
  }

  & npx.cmd prisma db execute --schema $schemaPath --file (Join-Path $migrationsRoot "$newMigrationName/migration.sql")
  if ($LASTEXITCODE -ne 0) {
    throw 'Failed to apply the Issue 015 migration to the legacy fixture.'
  }
} finally {
  Pop-Location
}
