$ErrorActionPreference = "Stop"

function Get-PrismaEngineLockingProcess {
    param([Parameter(Mandatory = $true)][string]$EnginePath)

    $resolvedEnginePath = [IO.Path]::GetFullPath($EnginePath)
    foreach ($nodeProcess in @(Get-Process -Name node -ErrorAction SilentlyContinue)) {
        try {
            foreach ($loadedModule in $nodeProcess.Modules) {
                if ([string]::Equals($loadedModule.FileName, $resolvedEnginePath, [StringComparison]::OrdinalIgnoreCase)) {
                    $nodeProcess
                    break
                }
            }
        }
        catch {
            # Inaccessible processes are not proof that the engine is unlocked.
            # The generate command below remains the final check before reset.
            continue
        }
    }
}

function Test-ExistingPrismaClient {
    & node scripts/check-reset-client.cjs | Out-Host
    return ($LASTEXITCODE -eq 0)
}

function Invoke-DatabaseReset {
    param(
        [Parameter(Mandatory = $true)]
        [string]$ProjectRoot
    )

    $backendDir = Join-Path -Path $ProjectRoot -ChildPath "Backend"
    $originalLocation = (Get-Location).Path
    $pushedLocation = $false
    $exitCode = 0
    $failedCommandExitCode = 0
    $previousNodeOptions = $env:NODE_OPTIONS

    try {
        if (-not (Test-Path -LiteralPath $backendDir -PathType Container)) {
            throw "Folder Backend tidak ditemukan di $backendDir"
        }
        if (-not (Get-Command npx.cmd -ErrorAction SilentlyContinue)) {
            throw "npx.cmd tidak ditemukan pada PATH."
        }

        Write-Host "Masuk ke folder Backend..." -ForegroundColor Cyan
        Push-Location -LiteralPath $backendDir
        $pushedLocation = $true
        $env:NODE_OPTIONS =
            ($previousNodeOptions + " --max-old-space-size=2048").Trim()

        $enginePath = Join-Path $backendDir 'node_modules\.prisma\client\query_engine-windows.dll.node'
        $lockingProcesses = @(Get-PrismaEngineLockingProcess -EnginePath $enginePath)
        if ($lockingProcesses.Count -gt 0) {
            $lockingProcessIds = ($lockingProcesses | ForEach-Object { $_.Id }) -join ', '
            if (-not (Test-ExistingPrismaClient)) {
                throw "Prisma Client perlu dibuat ulang dan engine sedang dipakai PID: $lockingProcessIds. Hentikan backend/Prisma Studio dengan Ctrl+C, lalu ulangi. Database belum di-reset."
            }
            Write-Host "Memakai Prisma Client yang sudah sesuai (engine dipakai PID: $lockingProcessIds)." -ForegroundColor Cyan
        } else {
            Write-Host "Menyiapkan Prisma Client..." -ForegroundColor Yellow
            & npx.cmd prisma generate | Out-Host
            if ($LASTEXITCODE -ne 0) {
                $failedCommandExitCode = $LASTEXITCODE
                throw "prisma generate gagal dengan exit code $LASTEXITCODE. Database belum di-reset."
            }
        }

        # Reset applies all migrations (including PengaturanKartuSiswa), then runs
        # Backend/prisma/seed.ts exactly once. Its tab/menu/submenu seeds include
        # Siswa > Daftar Siswa > Pengaturan Kartu Siswa.
        Write-Host "Resetting database dan menjalankan seed lengkap..." -ForegroundColor Yellow
        Write-Host "Termasuk migrasi kartu siswa dan seed tab/menu/submenu Pengaturan Kartu Siswa." -ForegroundColor Cyan
        & npx.cmd prisma migrate reset --force --skip-generate | Out-Host
        if ($LASTEXITCODE -ne 0) {
            $failedCommandExitCode = $LASTEXITCODE
            throw "prisma migrate reset/seed gagal dengan exit code $LASTEXITCODE. Database dapat sudah berubah sebagian; periksa output di atas sebelum menjalankan ulang."
        }

        Write-Host "Database reset dan seed dummy absensi selesai." -ForegroundColor Green
    }
    catch {
        $exitCode = if ($failedCommandExitCode -ne 0) { $failedCommandExitCode } else { 1 }
        Write-Host "Terjadi error saat reset database!" -ForegroundColor Red
        Write-Host $_.Exception.Message -ForegroundColor Red
    }
    finally {
        $env:NODE_OPTIONS = $previousNodeOptions
        if ($pushedLocation) {
            Set-Location -LiteralPath $originalLocation
        }
    }

    return $exitCode
}

if ($MyInvocation.InvocationName -ne '.') {
    exit (Invoke-DatabaseReset -ProjectRoot $PSScriptRoot)
}
