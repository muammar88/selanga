param(
  [Parameter(Mandatory = $true)]
  [string]$TestDatabaseUrl
)

$ErrorActionPreference = 'Stop'
$uri = [Uri]$TestDatabaseUrl
$databaseName = $uri.AbsolutePath.Trim('/')

if (
  $uri.Scheme -notin @('postgres', 'postgresql') -or
  $databaseName -notmatch '(test|integration|issue[-_]?055)'
) {
  throw 'TestDatabaseUrl must point to an isolated PostgreSQL test database.'
}

$backendRoot = Split-Path -Parent $PSScriptRoot
$migrationsRoot = Join-Path $backendRoot 'prisma/migrations'
$newMigrationName = '20261125120000_add_jadwal_absensi_umum_groups'

Push-Location $backendRoot
try {
  $oldMigrations = Get-ChildItem $migrationsRoot -Directory |
    Where-Object { $_.Name -ne $newMigrationName } |
    Sort-Object Name

  foreach ($migration in $oldMigrations) {
    & npx.cmd prisma db execute --url $TestDatabaseUrl --file (Join-Path $migration.FullName 'migration.sql')
    if ($LASTEXITCODE -ne 0) {
      throw "Failed to apply pre-existing migration $($migration.Name)."
    }
  }

  & npx.cmd prisma db execute --url $TestDatabaseUrl --file (Join-Path $PSScriptRoot 'fixtures/issue055-legacy-jadwal-absensi.sql')
  if ($LASTEXITCODE -ne 0) {
    throw 'Failed to insert the pre-migration jadwal absensi fixture.'
  }

  & npx.cmd prisma db execute --url $TestDatabaseUrl --file (Join-Path $migrationsRoot "$newMigrationName/migration.sql")
  if ($LASTEXITCODE -ne 0) {
    throw 'Failed to apply the Issue 055 migration to the legacy fixture.'
  }
} finally {
  Pop-Location
}
