$ErrorActionPreference = "Stop"

$backendDir = Split-Path -Parent $PSScriptRoot
$repositoryRoot = Split-Path -Parent $backendDir
$resetScript = Join-Path $repositoryRoot "resetdb.ps1"
$tempRoot = Join-Path ([IO.Path]::GetTempPath()) ("selanga-resetdb-" + [guid]::NewGuid().ToString("N"))
$shimDir = Join-Path $tempRoot "bin"
$originalLocation = (Get-Location).Path
$originalPath = $env:PATH
$originalNodeOptions = $env:NODE_OPTIONS

function Assert-True {
    param(
        [bool]$Condition,
        [string]$Message
    )

    if (-not $Condition) {
        throw $Message
    }
}

function Invoke-ResetScenario {
    param(
        [string]$Name,
        [int]$GenerateExit,
        [int]$ResetExit
    )

    $logPath = Join-Path $tempRoot "$Name.log"
    $env:RESETDB_SHIM_LOG = $logPath
    $env:RESETDB_GENERATE_EXIT = [string]$GenerateExit
    $env:RESETDB_RESET_EXIT = [string]$ResetExit
    $locationBeforeCall = (Get-Location).Path
    $nodeOptionsBeforeCall = $env:NODE_OPTIONS

    $output = @(Invoke-DatabaseReset -ProjectRoot $repositoryRoot 6>&1)
    $exitCodeValues = @($output | Where-Object { $_ -is [int] -or $_ -is [long] })
    Assert-True ($exitCodeValues.Count -gt 0) "Fungsi reset tidak mengembalikan exit code."
    $childExit = [int]$exitCodeValues[-1]
    $messageOutput = @($output | Where-Object { -not ($_ -is [int] -or $_ -is [long]) })
    $outputText = ($messageOutput | Out-String)
    $calls = @(Get-Content -LiteralPath $logPath -ErrorAction SilentlyContinue)

    Assert-True ((Get-Location).Path -eq $locationBeforeCall) "Lokasi proses tidak pulih setelah fungsi reset: $((Get-Location).Path)"
    Assert-True ($env:NODE_OPTIONS -eq $nodeOptionsBeforeCall) "NODE_OPTIONS proses tidak pulih setelah fungsi reset."

    return [pscustomobject]@{
        Name = $Name
        ExitCode = $childExit
        Output = $outputText
        Calls = $calls
    }
}

try {
    . $resetScript
    # Stub process inspection so this harness never depends on a running backend.
    $script:resetHarnessLocks = @()
    function Get-PrismaEngineLockingProcess {
        param([string]$EnginePath)
        $script:resetHarnessLocks
    }
    function Test-ExistingPrismaClient { return $script:clientCurrent }
    New-Item -ItemType Directory -Path $shimDir -Force | Out-Null
    $shim = @'
@echo off
>>"%RESETDB_SHIM_LOG%" echo %CD%^|%NODE_OPTIONS%^|%*
if "%1 %2"=="prisma generate" exit /b %RESETDB_GENERATE_EXIT%
if "%1 %2 %3 %4 %5"=="prisma migrate reset --force --skip-generate" exit /b %RESETDB_RESET_EXIT%
exit /b 99
'@
    Set-Content -LiteralPath (Join-Path $shimDir "npx.cmd") -Value $shim -Encoding Ascii

    $env:PATH = "$shimDir;$originalPath"
    $env:NODE_OPTIONS = "--stack-size=4096"
    Push-Location -LiteralPath $tempRoot
    $harnessLocation = (Get-Location).Path
    try {
        $script:resetHarnessLocks = @([pscustomobject]@{ Id = 4242 })
        $script:clientCurrent = $false
        $engineLocked = Invoke-ResetScenario -Name "engine-locked" -GenerateExit 0 -ResetExit 0
        Assert-True ($engineLocked.ExitCode -eq 1) "Engine terkunci harus menghentikan reset."
        Assert-True ($engineLocked.Calls.Count -eq 0) "Prisma dipanggil walaupun engine sudah diketahui terkunci."
        Assert-True ($engineLocked.Output.Contains("4242")) "Pesan engine terkunci tidak menyebut PID."
        Assert-True ($engineLocked.Output.Contains("Database belum di-reset")) "Status database pada engine terkunci tidak jelas."
        $script:clientCurrent = $true
        $reuse = Invoke-ResetScenario -Name "locked-current-client" -GenerateExit 17 -ResetExit 0
        Assert-True ($reuse.ExitCode -eq 0) "Client yang sesuai harus dapat dipakai saat engine terkunci."
        Assert-True ($reuse.Calls.Count -eq 1 -and $reuse.Calls[0].EndsWith("prisma migrate reset --force --skip-generate")) "Reset harus dipanggil sekali tanpa regenerate."
        $script:resetHarnessLocks = @()

        $generateFailure = Invoke-ResetScenario -Name "generate-failure" -GenerateExit 17 -ResetExit 0
        Assert-True ($generateFailure.ExitCode -eq 17) "Kegagalan generate tidak mempertahankan exit code 17; diterima $($generateFailure.ExitCode)."
        Assert-True ($generateFailure.Calls.Count -eq 1) "Reset dipanggil setelah generate gagal."
        Assert-True ($generateFailure.Calls[0].Contains("prisma generate")) "Panggilan generate pertama tidak sesuai."
        Assert-True ($generateFailure.Output.Contains("Database belum di-reset")) "Petunjuk generate gagal tidak menjelaskan bahwa database belum di-reset."
        Assert-True (-not $generateFailure.Output.Contains("Database reset dan seed dummy absensi selesai.")) "Generate yang gagal menghasilkan pesan sukses."

        $resetFailure = Invoke-ResetScenario -Name "reset-failure" -GenerateExit 0 -ResetExit 23
        Assert-True ($resetFailure.ExitCode -eq 23) "Kegagalan reset tidak mempertahankan exit code 23; diterima $($resetFailure.ExitCode)."
        Assert-True ($resetFailure.Calls.Count -eq 2) "Urutan generate/reset pada kegagalan reset tidak sesuai."
        Assert-True ($resetFailure.Calls[1].Contains("prisma migrate reset --force --skip-generate")) "Perintah reset tidak memakai --skip-generate."
        Assert-True ($resetFailure.Output.Contains("Database dapat sudah berubah sebagian")) "Pesan reset gagal tidak membedakan perubahan database yang mungkin sudah terjadi."
        Assert-True (-not $resetFailure.Output.Contains("Database reset dan seed dummy absensi selesai.")) "Reset yang gagal menghasilkan pesan sukses."

        $success = Invoke-ResetScenario -Name "success" -GenerateExit 0 -ResetExit 0
        Assert-True ($success.ExitCode -eq 0) "Jalur sukses tidak menghasilkan exit code 0; diterima $($success.ExitCode)."
        Assert-True ($success.Calls.Count -eq 2) "Jalur sukses tidak menjalankan tepat dua perintah Prisma."
        Assert-True ($success.Calls[0].Contains("prisma generate")) "Generate tidak menjadi perintah pertama."
        Assert-True ($success.Calls[1].Contains("prisma migrate reset --force --skip-generate")) "Reset tidak menjadi perintah kedua atau argumennya salah."
        Assert-True (-not ($success.Output -match "db seed")) "Jalur sukses memanggil seed manual tambahan."
        Assert-True ($success.Output.Contains("Database reset dan seed dummy absensi selesai.")) "Jalur sukses tidak menampilkan pesan berhasil."

        foreach ($scenario in @($generateFailure, $resetFailure, $success)) {
            foreach ($call in $scenario.Calls) {
                $parts = $call.Split("|", 3)
                Assert-True ($parts.Count -eq 3) "Log shim tidak lengkap: $call"
                Assert-True ($parts[0] -eq $backendDir) "Perintah tidak dijalankan dari folder Backend: $($parts[0])"
                Assert-True ($parts[1].Contains("--stack-size=4096")) "NODE_OPTIONS pemanggil hilang dari proses anak."
                Assert-True ($parts[1].Contains("--max-old-space-size=2048")) "NODE_OPTIONS reset tidak diterapkan dari folder lain."
            }
        }

        Assert-True ((Get-Location).Path -eq $harnessLocation) "Lokasi pemanggil harness berubah."
        Assert-True ($env:NODE_OPTIONS -eq "--stack-size=4096") "NODE_OPTIONS pemanggil harness berubah."

        Write-Output "resetdb harness: 5 skenario lulus (engine terkunci dengan client sesuai/usang, generate gagal, reset gagal, sukses)."
    }
    finally {
        Pop-Location
    }
}
finally {
    $env:PATH = $originalPath
    $env:NODE_OPTIONS = $originalNodeOptions
    Remove-Item Env:RESETDB_SHIM_LOG, Env:RESETDB_GENERATE_EXIT, Env:RESETDB_RESET_EXIT -ErrorAction SilentlyContinue
    Set-Location -LiteralPath $originalLocation
    $resolvedTempRoot = [IO.Path]::GetFullPath($tempRoot)
    $allowedTempParent = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\') + '\'
    if ($resolvedTempRoot.StartsWith($allowedTempParent, [StringComparison]::OrdinalIgnoreCase) -and
        [IO.Path]::GetFileName($resolvedTempRoot).StartsWith('selanga-resetdb-')) {
        Remove-Item -LiteralPath $resolvedTempRoot -Recurse -Force -ErrorAction SilentlyContinue
    }
}
