# Basit MySQL Sifre Sifirlama (YONETICI OLARAK CALISTIRIN)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "MySQL Root Sifresi Sifirlama - Basit Yontem" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Yeni sifreyi sor
$newPassword = Read-Host "Yeni MySQL root sifresini girin"
if ([string]::IsNullOrWhiteSpace($newPassword)) {
    $newPassword = "root"
    Write-Host "Varsayilan sifre kullaniliyor: root" -ForegroundColor Yellow
}

# MySQL servisini durdur
Write-Host "`n[1/5] MySQL servisini durduruyorum..." -ForegroundColor Yellow
Stop-Service MySQL80 -Force
Start-Sleep -Seconds 3

# MySQL'i skip-grant-tables ile baslat (ayri process olarak)
Write-Host "[2/5] MySQL'i guvenlik modunda baslatiyorum..." -ForegroundColor Yellow
$mysqlPath = "C:\Program Files\MySQL\MySQL Server 8.0"
$mysqldExe = Join-Path $mysqlPath "bin\mysqld.exe"

if (-not (Test-Path $mysqldExe)) {
    Write-Host "[HATA] mysqld.exe bulunamadi: $mysqldExe" -ForegroundColor Red
    exit 1
}

# MySQL'i skip-grant-tables modunda baslat (arka planda)
$mysqlProcess = Start-Process -FilePath $mysqldExe -ArgumentList "--skip-grant-tables", "--console" -PassThru -WindowStyle Hidden
Write-Host "[INFO] MySQL process baslatildi (PID: $($mysqlProcess.Id))" -ForegroundColor Gray

# MySQL'in baslamasini bekle
Write-Host "[INFO] MySQL'in hazir olmasini bekliyorum..." -ForegroundColor Yellow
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
            Write-Host "[OK] MySQL hazir! ($waited saniye beklendi)" -ForegroundColor Green
            Start-Sleep -Seconds 2
            break
        }
    } catch {
        # Devam et
    }
    if (($waited % 4) -eq 0) {
        Write-Host "  Bekleniyor... ($waited/$maxWait saniye)" -ForegroundColor Gray
    }
}

if (-not $mysqlReady) {
    Write-Host "[HATA] MySQL baslamadi! Process'i durduruyorum..." -ForegroundColor Red
    Stop-Process -Id $mysqlProcess.Id -Force -ErrorAction SilentlyContinue
    Start-Service MySQL80
    exit 1
}

# MySQL'e baglan ve sifreyi guncelle
Write-Host "[3/5] Sifreyi guncelliyorum..." -ForegroundColor Yellow
$mysqlExe = Join-Path $mysqlPath "bin\mysql.exe"

# MySQL 8.0 icin ALTER USER kullan
$sqlCommand = "ALTER USER 'root'@'localhost' IDENTIFIED BY '$newPassword'; FLUSH PRIVILEGES;"
$result = $sqlCommand | & $mysqlExe -u root 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "[OK] Sifre guncellendi!" -ForegroundColor Green
} else {
    Write-Host "[HATA] Sifre guncelleme basarisiz!" -ForegroundColor Red
    Write-Host "Hata: $result" -ForegroundColor Red
}

# MySQL process'ini durdur
Write-Host "[4/5] MySQL process'ini durduruyorum..." -ForegroundColor Yellow
Stop-Process -Id $mysqlProcess.Id -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

# MySQL'i normal modda baslat
Write-Host "[5/5] MySQL'i normal modda baslatiyorum..." -ForegroundColor Yellow
Start-Service MySQL80
Start-Sleep -Seconds 5

# Test et
Write-Host "`n[TEST] Yeni sifreyle baglantiyi test ediyorum..." -ForegroundColor Yellow
$testSql = "SELECT 1;" | & $mysqlExe -u root -p"$newPassword" 2>&1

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
    Write-Host "Test hatasi: $testSql" -ForegroundColor Red
}

Write-Host ""
Write-Host "Script tamamlandi!" -ForegroundColor Cyan


