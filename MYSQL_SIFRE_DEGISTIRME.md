# MySQL Şifresini Değiştirme - Basit Yöntem

## Yöntem 1: MySQL Workbench ile (EN KOLAY)

1. **MySQL Workbench'i açın**

2. **"Local instance MySQL80" üzerine sağ tıklayın**

3. **"Edit Connection" seçin**

4. **"Store in Vault" butonuna tıklayın**

5. **Şifre alanını BOŞ BIRAKIN** (veya mevcut şifreyi girin)

6. **"Test Connection" ile test edin**
   - Bağlanabiliyorsanız → Adım 7'ye geçin
   - Bağlanamıyorsanız → Yöntem 2'yi deneyin

7. **"OK" ile kaydedin**

8. **Bağlantıya çift tıklayarak bağlanın**

9. **Query Editor'de şu komutu çalıştırın:**
   ```sql
   ALTER USER 'root'@'localhost' IDENTIFIED BY '1234';
   FLUSH PRIVILEGES;
   ```

10. **"Execute" butonuna tıklayın**

11. **Başarılı olduğunu kontrol edin**

---

## Yöntem 2: Komut Satırı ile (YÖNETİCİ OLARAK)

### Adım 1: MySQL Servisini Durdurun
```powershell
# PowerShell'i YÖNETİCİ OLARAK açın
Stop-Service MySQL80 -Force
```

### Adım 2: MySQL'i Skip-Grant-Tables Modunda Başlatın
```powershell
cd "C:\Program Files\MySQL\MySQL Server 8.0\bin"
Start-Process -FilePath ".\mysqld.exe" -ArgumentList "--skip-grant-tables","--console"
```

**NOT:** Bu pencereyi açık bırakın, yeni bir PowerShell penceresi açın.

### Adım 3: Yeni PowerShell Penceresinde MySQL'e Bağlanın
```powershell
cd "C:\Program Files\MySQL\MySQL Server 8.0\bin"
.\mysql.exe -u root
```

### Adım 4: Şifreyi Değiştirin
MySQL komut satırında:
```sql
ALTER USER 'root'@'localhost' IDENTIFIED BY '1234';
FLUSH PRIVILEGES;
EXIT;
```

### Adım 5: İlk Penceredeki MySQL'i Durdurun
- İlk PowerShell penceresine dönün
- Ctrl+C ile MySQL'i durdurun

### Adım 6: MySQL Servisini Normal Modda Başlatın
```powershell
Start-Service MySQL80
```

### Adım 7: Test Edin
```powershell
cd "C:\Program Files\MySQL\MySQL Server 8.0\bin"
.\mysql.exe -u root -p1234
# Bağlanabiliyorsanız başarılı!
```

---

## Yöntem 3: MySQL Workbench - Admin Olarak Bağlanma

Eğer MySQL Workbench'te bağlanamıyorsanız:

1. **MySQL Workbench'i YÖNETİCİ OLARAK açın**

2. **"Local instance MySQL80" üzerine sağ tıklayın**

3. **"Edit Connection" seçin**

4. **"Store in Vault" → Şifreyi BOŞ bırakın**

5. **"Test Connection" → Bağlanmayı deneyin**

6. **Bağlanabiliyorsanız → Query Editor'de şifreyi değiştirin:**
   ```sql
   ALTER USER 'root'@'localhost' IDENTIFIED BY '1234';
   FLUSH PRIVILEGES;
   ```

---

## Sorun Giderme

### "Access Denied" hatası alıyorsanız:
- MySQL servisini durdurun
- Skip-grant-tables modunda başlatın
- Şifreyi değiştirin

### MySQL servisini durduramıyorsanız:
- Görev Yöneticisi'ni açın (Ctrl+Shift+Esc)
- "Hizmetler" sekmesine gidin
- "MySQL80" servisini bulun
- Sağ tıklayın → "Durdur"

### Port 3306 kullanılıyor hatası:
- MySQL process'lerini durdurun:
  ```powershell
  Get-Process mysqld | Stop-Process -Force
  ```

---

## Başarılı Olduktan Sonra

1. **server/.env dosyasını güncelleyin:**
   ```
   DB_PASSWORD=1234
   ```

2. **Backend'i yeniden başlatın** (nodemon otomatik yeniden başlatacak)

3. **Backend terminalinde şu mesajı görmelisiniz:**
   ```
   [OK] Veritabani baglantisi BASARILI!
   ```

4. **Kayıt işlemini test edin!**


