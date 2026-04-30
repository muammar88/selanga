# e:\Project\1job\selanga\clean-names.ps1
param (
    [Parameter(Mandatory=$true, HelpMessage="Masukkan lokasi folder target")]
    [string]$TargetFolder,

    [Parameter(Mandatory=$true, HelpMessage="Masukkan kata yang ingin dicari")]
    [string]$SearchString,

    [Parameter(Mandatory=$true, HelpMessage="Masukkan kata pengganti (kosongkan jika ingin menghapus)")]
    [string]$ReplaceString = ""
)

if (-not (Test-Path $TargetFolder)) {
    Write-Error "Folder tidak ditemukan: $TargetFolder"
    return
}

$TargetFolder = Resolve-Path $TargetFolder

# --- LANGKAH 1: RENAME FILE & FOLDER ---
Write-Host "`n[1/2] Mengubah Nama File & Folder..." -ForegroundColor Cyan
$items = Get-ChildItem -Path $TargetFolder -Recurse | Sort-Object -Property FullName -Descending

$renameCount = 0
foreach ($item in $items) {
    if ($item.Name.Contains($SearchString)) {
        $newName = $item.Name.Replace($SearchString, $ReplaceString)
        if (-not [string]::IsNullOrWhiteSpace($newName)) {
            try {
                Rename-Item -Path $item.FullName -NewName $newName -ErrorAction Stop
                $renameCount++
            } catch {
                Write-Warning "Gagal rename $($item.Name): $($_.Exception.Message)"
            }
        }
    }
}
Write-Host "Selesai: $renameCount item diganti namanya." -ForegroundColor Green

# --- LANGKAH 2: UPDATE ISI FILE ---
Write-Host "`n[2/2] Memperbarui Isi File (Imports, Class names, dll)..." -ForegroundColor Cyan
# Kita ambil daftar file lagi (karena mungkin ada yang sudah berganti nama di langkah 1)
$files = Get-ChildItem -Path $TargetFolder -Recurse -File

$updateCount = 0
foreach ($file in $files) {
    try {
        # Baca isi file
        $content = Get-Content -Path $file.FullName -Raw -ErrorAction SilentlyContinue

        if ($null -ne $content -and $content.Contains($SearchString)) {
            Write-Host "Updating content: $($file.Name)" -ForegroundColor Gray
            $newContent = $content.Replace($SearchString, $ReplaceString)

            # Simpan kembali ke file
            Set-Content -Path $file.FullName -Value $newContent -Encoding UTF8
            $updateCount++
        }
    } catch {
        # Abaikan file jika terkunci atau binary
    }
}
Write-Host "Selesai: $updateCount file diperbarui isinya." -ForegroundColor Green
Write-Host "`n[SEMUA PROSES SELESAI]" -ForegroundColor Cyan
