# MySQL Sifre Sifirlama Scripti
# Bu scripti YONETICI OLARAK calistirin!

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "MySQL Root Sifresi Sifirlama" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# MySQL servis adini kontrol et
$mysqlService = Get-Service -Name "MySQL80" -ErrorAction SilentlyContinue
if (-not $mysqlService) {
    Write-Host "[HATA] MySQL80 servisi bulunamadi!" -ForegroundColor Red
    Write-Host "Lutfen MySQL servis adini kontrol edin: Get-Service -Name '*mysql*'" -ForegroundColor Yellow
    exit 1
}

Write-Host "[OK] MySQL servisi bulundu: $($mysqlService.Name)" -ForegroundColor Green
Write-Host ""

# Yeni sifreyi sor
$newPassword = Read-Host "Yeni MySQL root sifresini girin (bos birakirsaniz 'root' kullanilacak)"
if ([string]::IsNullOrWhiteSpace($newPassword)) {
    $newPassword = "root"
    Write-Host "Varsayilan sifre kullaniliyor: root" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "[INFO] MySQL servisini durduruyorum..." -ForegroundColor Yellow
Stop-Service -Name "MySQL80" -Force
Start-Sleep -Seconds 3

# MySQL'i skip-grant-tables modunda başlatmak için my.ini dosyasını bul
$mysqlPath = "C:\Program Files\MySQL\MySQL Server 8.0"
$myIniPath = Join-Path $mysqlPath "my.ini"
$myCnfPath = Join-Path $mysqlPath "my.cnf"

$configFile = $null
if (Test-Path $myIniPath) {
    $configFile = $myIniPath
} elseif (Test-Path $myCnfPath) {
    $configFile = $myCnfPath
} else {
    # ProgramData altında ara
    $programDataPath = "$env:ProgramData\MySQL\MySQL Server 8.0\my.ini"
    if (Test-Path $programDataPath) {
        $configFile = $programDataPath
    }
}

if ($configFile) {
    Write-Host "[OK] Config dosyasi bulundu: $configFile" -ForegroundColor Green
    
    # Config dosyasini yedekle
    $backupFile = "$configFile.backup_$(Get-Date -Format 'yyyyMMdd_HHmmss')"
    Copy-Item $configFile $backupFile
    Write-Host "[OK] Yedek olusturuldu: $backupFile" -ForegroundColor Green
    
    # [mysqld] bolumune skip-grant-tables ekle
    $content = Get-Content $configFile -Raw
    if ($content -notmatch "skip-grant-tables") {
        $content = $content -replace "(\[mysqld\])", "`$1`nskip-grant-tables"
        Set-Content -Path $configFile -Value $content -NoNewline
        Write-Host "[OK] skip-grant-tables eklendi" -ForegroundColor Green
    }
} else {
    Write-Host "[UYARI] Config dosyasi bulunamadi, MySQL'i komut satirindan baslatacagim" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "[INFO] MySQL'i skip-grant-tables modunda baslatiyorum..." -ForegroundColor Yellow
Start-Service -Name "MySQL80"

# MySQL'in baslamasini bekle (daha uzun bekleme)
Write-Host "[INFO] MySQL'in baslamasini bekliyorum..." -ForegroundColor Yellow
$maxWait = 30
$waited = 0
$mysqlReady = $false

while ($waited -lt $maxWait) {
    Start-Sleep -Seconds 2
    $waited += 2
    try {
        $testConn = Test-NetConnection -ComputerName localhost -Port 3306 -WarningAction SilentlyContinue -ErrorAction SilentlyContinue
        if ($testConn.TcpTestSucceeded) {
            $mysqlReady = $true
            Write-Host "[OK] MySQL basladi (bekleme: $waited saniye)" -ForegroundColor Green
            Start-Sleep -Seconds 3
            break
        }
    } catch {
        # Devam et
    }
    Write-Host "  Bekleniyor... ($waited/$maxWait saniye)" -ForegroundColor Gray
}

if (-not $mysqlReady) {
    Write-Host "[HATA] MySQL baslamadi! Manuel kontrol gerekebilir." -ForegroundColor Red
    Write-Host "MySQL servisini kontrol edin: Get-Service MySQL80" -ForegroundColor Yellow
    exit 1
}

# MySQL'e baglan ve sifreyi guncelle
Write-Host ""
Write-Host "[INFO] MySQL sifresini guncelliyorum..." -ForegroundColor Yellow

$mysqlExe = Join-Path $mysqlPath "bin\mysql.exe"
if (-not (Test-Path $mysqlExe)) {
    Write-Host "[HATA] mysql.exe bulunamadi: $mysqlExe" -ForegroundColor Red
    Write-Host "Lutfen MySQL kurulum yolunu kontrol edin" -ForegroundColor Yellow
    exit 1
}

# MySQL 8.0 için ALTER USER kullan (PASSWORD() fonksiyonu MySQL 8.0'da yok)
Write-Host "[INFO] MySQL 8.0 icin ALTER USER komutunu kullaniyorum..." -ForegroundColor Yellow
$sqlCommand = "ALTER USER 'root'@'localhost' IDENTIFIED BY '$newPassword'; FLUSH PRIVILEGES;"
$sqlCommand | & $mysqlExe -u root

if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] Sifre guncellendi!" -ForegroundColor Green
} else {
    Write-Host "[HATA] Sifre guncelleme basarisiz. Hata kodu: $LASTEXITCODE" -ForegroundColor Red
    Write-Host "Manuel olarak deneyebilirsiniz:" -ForegroundColor Yellow
    Write-Host "  $mysqlExe -u root" -ForegroundColor White
    Write-Host "  ALTER USER 'root'@'localhost' IDENTIFIED BY '$newPassword';" -ForegroundColor White
    Write-Host "  FLUSH PRIVILEGES;" -ForegroundColor White
    Write-Host "  EXIT;" -ForegroundColor White
}

# MySQL'i normal modda yeniden baslat
Write-Host ""
Write-Host "[INFO] MySQL'i normal modda yeniden baslatiyorum..." -ForegroundColor Yellow
Stop-Service -Name "MySQL80" -Force
Start-Sleep -Seconds 2

if ($configFile) {
    # skip-grant-tables'i kaldir
    $content = Get-Content $configFile -Raw
    $content = $content -replace "skip-grant-tables\s*\r?\n", ""
    Set-Content -Path $configFile -Value $content -NoNewline
    Write-Host "[OK] skip-grant-tables kaldirildi" -ForegroundColor Green
}

Start-Service -Name "MySQL80"
Start-Sleep -Seconds 3

# Test et
Write-Host ""
Write-Host "[TEST] Yeni sifreyle baglantiyi test ediyorum..." -ForegroundColor Yellow
$testResult = & $mysqlExe -u root -p"$newPassword" -e "SELECT 1;" 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "[BASARILI] MySQL sifresi sifirlandi!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Yeni sifre: $newPassword" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Simdi server/.env dosyasini guncelleyin:" -ForegroundColor Yellow
    Write-Host "DB_PASSWORD=$newPassword" -ForegroundColor White
} else {
    Write-Host "[HATA] Sifre testi basarisiz. Manuel kontrol gerekebilir." -ForegroundColor Red
}

Write-Host ""
Write-Host "Script tamamlandi!" -ForegroundColor Cyan

