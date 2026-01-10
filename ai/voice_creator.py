import pyttsx3
import os

def save_offline_mp3():
    # Motoru başlat
    engine = pyttsx3.init()

    # --- AYARLAR ---
    engine.setProperty('rate', 150)    # Hız (Daha yavaş istersen düşür)
    engine.setProperty('volume', 1.0)  # Ses seviyesi

    # --- İNGİLİZCE SESİ BULMA ---
    # Metin İngilizce olduğu için İngilizce aksanı seçmeye çalışıyoruz
    voices = engine.getProperty('voices')
    found_english = False
    
    for voice in voices:
        # ID veya isim içinde 'english', 'en-us', 'en-gb' arıyoruz
        if "english" in voice.name.lower() or "en-" in voice.id.lower():
            engine.setProperty('voice', voice.id)
            found_english = True
            print(f"Seçilen Ses: {voice.name}")
            break
    
    if not found_english:
        print("UYARI: İngilizce ses bulunamadı, varsayılan ses (Türkçe olabilir) kullanılıyor.")

    # --- METİN ---
    text = """
    Hey Jamie! Over here! I didn’t think you’d make it through this traffic. 
    It’s absolutely chaotic outside today. I was actually just sitting here 
    thinking about how crazy work has been lately. We are launching that new 
    software update next week, so the whole team is in panic mode. 
    I think I’ve been living on caffeine and energy bars for the last three days. 
    Anyway, enough about me. It is really good to see you.
    """

    print("Dosya oluşturuluyor...")

    # Dosyayı kaydet
    dosya_adi = "test_audio_2.mp3"
    engine.save_to_file(text, dosya_adi)

    # BU KOMUT ÇOK ÖNEMLİDİR (Yoksa dosya oluşmaz)
    engine.runAndWait()

    print(f"Tamamlandı! '{dosya_adi}' dosyası masaüstünde (veya çalıştığı klasörde) oluşturuldu.")
    
    # Dosyayı otomatik açmayı dene (Windows)
    try:
        os.system(f"start {dosya_adi}")
    except:
        pass

if __name__ == "__main__":
    save_offline_mp3()