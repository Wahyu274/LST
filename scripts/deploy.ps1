<#
  Deploy satu perintah: commit semua perubahan lalu push ke main. Integrasi Git bawaan
  Hostinger otomatis build dan deploy dari main (biasanya sekitar 2 menit).

  Pemakaian:
    npm run deploy
    npm run deploy -- -Message "Ubah teks beranda"
    powershell -ExecutionPolicy Bypass -File scripts/deploy.ps1 -Message "..." [-SkipCheck] [-DryRun]

  -SkipCheck  lewati cek TypeScript sebelum push (tidak disarankan)
  -DryRun     tampilkan apa yang akan dilakukan tanpa commit/push
#>
param(
  [string]$Message = "",
  [switch]$SkipCheck,
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$Branch = 'main'

function Fail([string]$text) {
  Write-Host ""
  Write-Host "GAGAL: $text" -ForegroundColor Red
  exit 1
}

function Invoke-Git {
  # Jalankan git dan hentikan script kalau gagal.
  & git @args
  if ($LASTEXITCODE -ne 0) { Fail "perintah 'git $($args -join ' ')' gagal." }
}

Set-Location (Split-Path -Parent $PSScriptRoot)

# 1. Pastikan berada di branch main
$current = (& git rev-parse --abbrev-ref HEAD).Trim()
if ($current -ne $Branch) {
  Fail "sekarang di branch '$current'. Pindah dulu ke main: git checkout $Branch"
}

# 2. Cek ada perubahan atau commit yang belum di-push
$changes = & git status --porcelain
& git fetch origin $Branch --quiet
if ($LASTEXITCODE -ne 0) { Fail "tidak bisa mengambil data dari GitHub (cek internet / login)." }
$ahead = [int](& git rev-list --count "origin/$Branch..HEAD")

if (-not $changes -and $ahead -eq 0) {
  Write-Host "Tidak ada perubahan untuk di-deploy." -ForegroundColor Yellow
  exit 0
}

if ($changes) {
  Write-Host "Perubahan yang akan di-commit:" -ForegroundColor Cyan
  $changes | ForEach-Object { Write-Host "  $_" }

  # Jangan sampai file rahasia ikut ter-commit
  $secret = $changes | Where-Object { $_ -match '(\.env($|\.)|sandi\.md|hostinger\.env|credentials|\.pem$|\.key$)' }
  if ($secret) {
    Fail "ada file yang kelihatannya berisi rahasia:`n$($secret -join "`n")`nKeluarkan dulu dari commit (atau tambahkan ke .gitignore)."
  }
}

# 3. Cek TypeScript supaya build di Hostinger tidak gagal
if (-not $SkipCheck) {
  Write-Host ""
  Write-Host "Cek TypeScript..." -ForegroundColor Cyan
  # .next/types sisa build lama (mis. dari branch lain) bikin error palsu; Next membuatnya ulang saat build.
  if (Test-Path '.next/types') { Remove-Item -Recurse -Force '.next/types' }
  & npx tsc --noEmit -p .
  if ($LASTEXITCODE -ne 0) { Fail "ada error TypeScript. Perbaiki dulu (atau pakai -SkipCheck)." }
}

if ($DryRun) {
  Write-Host ""
  Write-Host "DryRun: tidak ada yang di-commit atau di-push." -ForegroundColor Yellow
  exit 0
}

# 4. Commit
if ($changes) {
  if (-not $Message) { $Message = "chore: update website $(Get-Date -Format 'yyyy-MM-dd HH:mm')" }
  Invoke-Git add -A
  Invoke-Git commit -m $Message
}

# 5. Ambil perubahan terbaru dari GitHub lalu push
Invoke-Git pull --rebase origin $Branch
Invoke-Git push origin $Branch

$sha = (& git rev-parse --short HEAD).Trim()
Write-Host ""
Write-Host "Berhasil push $sha ke $Branch." -ForegroundColor Green
Write-Host "Hostinger otomatis build dan deploy dari $Branch (biasanya sekitar 2 menit)."
Write-Host "Pantau progres di hPanel Hostinger, atau cek https://lifesolution.co.id setelah beberapa menit."
