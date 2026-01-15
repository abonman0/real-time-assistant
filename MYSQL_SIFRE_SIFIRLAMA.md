# MySQL Root Şifresi Sıfırlama Rehberi

## ⚠️ ÖNEMLİ: Bu işlemler için YÖNETİCİ YETKİSİ gereklidir!

## Yöntem 1: PowerShell Script ile (Önerilen)

1. **PowerShell'i YÖNETİCİ OLARAK açın:**
   - Windows tuşuna basın
   - "PowerShell" yazın
   - Sağ tıklayın → "Yönetici olarak çalıştır"

2. **Proje klasörüne gidin:**
   ```powershell
   cd C:\Users\Admin\Desktop\real-time-assistant
   ```

3. **Script'i çalıştırın:**
   ```powershell
   .\reset_mysql_password.ps1
   ```

4. **Yeni şifreyi girin** (boş bırakırsanız "root" kullanılır)

5. **Script tamamlandıktan sonra**, `server/.env` dosyasını güncelleyin:
   ```
   DB_PASSWORD=yeni_şifreniz
   ```

---

## Yöntem 2: Manuel Adımlar

### Adım 1: MySQL Servisini Durdurun
```powershell
# PowerShell'i YÖNETİCİ OLARAK açın
Stop-Service MySQL80 -Force
```

### Adım 2: MySQL'i Güvenlik Modunda Başlatın
```powershell
# MySQL'i skip-grant-tables modunda başlat
cd "C:\Program Files\MySQL\MySQL Server 8.0\bin"
.\mysqld.exe --skip-grant-tables --console
```

**NOT:** Bu pencereyi açık bırakın, yeni bir PowerShell penceresi açın.

### Adım 3: Yeni PowerShell Penceresinde MySQL'e Bağlanın
```powershell
cd "C:\Program Files\MySQL\MySQL Server 8.0\bin"
.\mysql.exe -u root
```

### Adım 4: Şifreyi Güncelleyin
MySQL komut satırında şu komutları çalıştırın:
```sql
USE mysql;
ALTER USER 'root'@'localhost' IDENTIFIED BY 'yeni_şifreniz';
FLUSH PRIVILEGES;
EXIT;
```

### Adım 5: MySQL'i Normal Modda Yeniden Başlatın
1. İlk PowerShell penceresindeki MySQL'i durdurun (Ctrl+C)
2. Servisi normal modda başlatın:
```powershell
Start-Service MySQL80
```

### Adım 6: Test Edin
```powershell
cd "C:\Program Files\MySQL\MySQL Server 8.0\bin"
.\mysql.exe -u root -p
# Şifreyi girin: yeni_şifreniz
```

### Adım 7: .env Dosyasını Güncelleyin
`server/.env` dosyasını açın ve şu satırı güncelleyin:
```
DB_PASSWORD=yeni_şifreniz
```

---

## Yöntem 3: MySQL Workbench ile (Görsel Arayüz)

1. **MySQL Workbench'i açın**

2. **"Local instance MySQL80"** üzerine sağ tıklayın

3. **"Edit Connection"** seçin

4. Eğer bağlanamıyorsanız:
   - MySQL servisini durdurun (Yöntem 2, Adım 1)
   - MySQL'i skip-grant-tables modunda başlatın (Yöntem 2, Adım 2)
   - Workbench'te bağlanmayı deneyin
   - Şifreyi güncelleyin

---

## Yöntem 4: my.ini Dosyasını Düzenleme

1. **my.ini dosyasını bulun:**
   - Genellikle: `C:\ProgramData\MySQL\MySQL Server 8.0\my.ini`
   - Veya: `C:\Program Files\MySQL\MySQL Server 8.0\my.ini`

2. **Dosyayı YÖNETİCİ OLARAK açın** (Notepad++ veya VS Code)

3. **`[mysqld]` bölümüne ekleyin:**
   ```ini
   [mysqld]
   skip-grant-tables
   ```

4. **MySQL servisini yeniden başlatın:**
   ```powershell
   Restart-Service MySQL80
   ```

5. **MySQL'e bağlanın ve şifreyi güncelleyin** (Yöntem 2, Adım 3-4)

6. **my.ini'den `skip-grant-tables` satırını kaldırın**

7. **MySQL servisini yeniden başlatın**

---

## Sorun Giderme

### "Access Denied" hatası alıyorsanız:
- MySQL servisinin durduğundan emin olun
- skip-grant-tables modunda başlattığınızdan emin olun
- Yönetici yetkisiyle çalıştırdığınızdan emin olun

### MySQL servisini durduramıyorsanız:
- Görev Yöneticisi'ni açın (Ctrl+Shift+Esc)
- "Hizmetler" sekmesine gidin
- "MySQL80" servisini bulun
- Sağ tıklayın → "Durdur"

### Script çalışmıyorsa:
- PowerShell execution policy'yi kontrol edin:
  ```powershell
  Get-ExecutionPolicy
  ```
- Gerekirse değiştirin:
  ```powershell
  Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
  ```

---

## Başarılı Olduktan Sonra

1. `server/.env` dosyasını güncelleyin
2. Backend'i yeniden başlatın:
   ```powershell
   cd server
   npm run dev
   ```
3. Kayıt işlemini test edin

---

## Güvenlik Notu

- Şifreyi güçlü tutun (en az 8 karakter, büyük/küçük harf, rakam, özel karakter)
- Şifreyi güvenli bir yerde saklayın
- `.env` dosyasını Git'e commit etmeyin (zaten .gitignore'da olmalı)


