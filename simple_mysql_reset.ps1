# Basit MySQL Şifre Sıfırlama (YÖNETİCİ OLARAK ÇALIŞTIRIN)

Write-Host "MySQL Şifre Sıfırlama - Basit Yöntem" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# MySQL servisini durdur
Write-Host "1. MySQL servisini durduruyorum..." -ForegroundColor Yellow
Stop-Service MySQL80 -Force
Start-Sleep -Seconds 2

# MySQL'i skip-grant-tables ile başlat
Write-Host "2. MySQL'i güvenlik modunda başlatıyorum..." -ForegroundColor Yellow
$mysqlPath = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe"
if (Test-Path $mysqlPath) {
    Start-Process -FilePath $mysqlPath -ArgumentList "--skip-grant-tables" -WindowStyle Hidden
    Start-Sleep -Seconds 5
    Write-Host "   MySQL başlatıldı (skip-grant-tables modu)" -ForegroundColor Green
} else {
    Write-Host "   ❌ mysqld.exe bulunamadı" -ForegroundColor Red
    exit 1
}

# Yeni şifreyi sor
$newPassword = Read-Host "`n3. Yeni MySQL root şifresini girin"
if ([string]::IsNullOrWhiteSpace($newPassword)) {
    $newPassword = "root"
}

# MySQL'e bağlan ve şifreyi güncelle
Write-Host "`n4. Şifreyi güncelliyorum..." -ForegroundColor Yellow
$mysqlExe = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"

# MySQL 8.0 için ALTER USER kullan
$sql = "ALTER USER 'root'@'localhost' IDENTIFIED BY '$newPassword'; FLUSH PRIVILEGES;"
$sql | & $mysqlExe -u root

# Normal modda yeniden başlat
Write-Host "`n5. MySQL'i normal modda yeniden başlatıyorum..." -ForegroundColor Yellow
Get-Process mysqld -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2
Start-Service MySQL80
Start-Sleep -Seconds 3

# Test
Write-Host "`n6. Bağlantıyı test ediyorum..." -ForegroundColor Yellow
$test = "SELECT 1;" | & $mysqlExe -u root -p"$newPassword" 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "`n✅ BAŞARILI! Şifre sıfırlandı: $newPassword" -ForegroundColor Green
    Write-Host "`nserver/.env dosyasını güncelleyin:" -ForegroundColor Yellow
    Write-Host "DB_PASSWORD=$newPassword" -ForegroundColor White
} else {
    Write-Host "`n⚠️ Test başarısız, manuel kontrol gerekebilir" -ForegroundColor Yellow
}


