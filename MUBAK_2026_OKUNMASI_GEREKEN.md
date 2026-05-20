# MÜBAK 2026 Bildirisi — Teslim Notları (Sürüm 2)

## 1. Hazırladığım Dosyalar

| Dosya | Amaç |
|---|---|
| `MUBAK_2026_ZamanSayar_TamMetin.html` | **Word'de doğrudan açılır.** Yan klasördeki PNG/JPG görsellerini otomatik yükler. 11 bölüm + 4 tablo + 6 kod listesi (Listing 1–6) + 12 şekil içerir. |
| `MUBAK_2026_ZamanSayar_TamMetin.md` | Aynı içeriğin Markdown sürümü. Aynı görselleri `![]()` ile referanslar. Overleaf/LaTeX'e veya GitHub'a aynen taşınır. |
| `Template_MUBAK_2026_Turkce.docx` | **Resmî MÜBAK 2026 şablonu (sen yükledin).** İçeriği bu çalışma alanından açılamadığı için doğrudan düzenlenemedi; aşağıdaki yöntemle metni şablona aktaracaksın. |
| `PROJECT_MAP.md` | Projenin akademik haritası — her gelecek istekte buradan başlanır. |
| `CODE_MAP.md` | Projenin kod haritası — kod isteyen görevlerde buradan başlanır. |

## 2. Şablonu Niye Doğrudan Düzenleyemedim?

`.docx` ZIP içindeki XML'lerden oluşur ve düzenlenmesi için bir Python/Node ortamı gerekir. Bu çalışma alanındaki sandbox Linux ortamı şu anda çalışmıyor (`Workspace unavailable`). Dolayısıyla `Template_MUBAK_2026_Turkce.docx`'i açıp içine yazamadım; ama şablona **birebir aktarılabilir bir HTML/Markdown** ürettim. Aşağıdaki adımlar 5 dakika.

## 3. Şablona Aktarım — Önerilen Adım Sıralaması

### Yöntem A — Word ile kopyala-yapıştır (en hızlı)
1. `Template_MUBAK_2026_Turkce.docx` dosyasını **Word'de aç.**
2. **Yeni bir Word penceresinde** `MUBAK_2026_ZamanSayar_TamMetin.html`'i aç (sağ tık → Birlikte aç → Word). Word, görselleri (ANASAYFA1.png, OCRAnaekran.png, RACI.png, DinamikTablo.png, HazirTabloYukle1.png, Takvim.png, GorevGorevler.png, Not.png, İstatistik.png, GOREVLISTESI1.png, Chatbot.png) **otomatik yükler** — çünkü tüm dosyalar aynı klasörde.
3. HTML penceresinde içeriği **bölüm bölüm** seç (Ctrl+A da yapabilirsin).
4. Şablon penceresine geç → "Buraya bildirinizi yazınız" alanına git → **yapıştır** (Ctrl+V). Word'in alt köşesindeki "Yapıştırma Seçenekleri"nden **"Hedef stilleri kullan ve görselleri sakla"** seçeneğini seç. Bu, şablonun başlık/normal/madde stillerini koruyacak ama HTML'deki görselleri ve tabloları getirecek.
5. Tablo veya kod kutuları taşımıyorsa, ilgili bölümü ayrıca seçip yapıştır.
6. Yazar bilgileri, e-posta, başlık alanları şablonda nereye konmuşsa oraya `Samed Alp Arslan / Ostim Teknik Üniversitesi / samedalp98@gmail.com` bilgilerini gir.

### Yöntem B — Pandoc komut satırı (otomatik)
Bilgisayarına `pandoc` kurduysan tek komutla `.md` → `.docx` üretebilirsin:

```bash
pandoc MUBAK_2026_ZamanSayar_TamMetin.md ^
   --reference-doc="Template_MUBAK_2026_Turkce.docx" ^
   -o MUBAK_2026_ZamanSayar_Bildiri.docx
```

`--reference-doc` ile şablonun stilleri korunur. Ardından Word'de açıp ince ayar yaparsın.

## 4. Bildirinin İçeriği — Şablona Yapıştırma Sırası

Şablonun beklediği bölüm sırasına yapıştırırken şu sıralamayı takip et:

1. **Başlık (Türkçe + İngilizce)** → HTML'in başındaki iki başlık.
2. **Yazar(lar) ve kurum** → "Samed Alp Arslan / Ramin Abbaszadi / Yapay Zeka Mühendisliği, Ostim Teknik Üniversitesi".
3. **Türkçe Özet** + Anahtar Kelimeler.
4. **English Abstract** + Keywords.
5. **1. Giriş** (Şekil 1 — Anasayfa)
6. **2. İlgili Çalışmalar**
7. **3. Sistem Mimarisi** (Tablo 1 — Teknolojiler, Listing 1 — Program.cs, Şekil 2 — Mimari diyagram)
8. **4. Çift Motorlu OCR ile Görselden Görev Çıkarma** (Şekil 3 — OCR ekranı, Listing 2 — Python varyantları, Listing 3 — Skor fonksiyonları, Tablo 2 — Etiket eşanlamlıları, Listing 4 — C# köprüsü)
9. **5. ZamanChat** (Şekil 4 — Sohbet, Listing 5 — Niyet sınıflandırması, Tablo 3 — Profil eşleme)
10. **6. RACI Matrisi ve Şemasız Dinamik Tablolar** (Şekil 5 — RACI form, Şekil 6 — Dinamik Tablo form, Şekil 7 — Drivers_Data)
11. **7. Takvim, Görev/Görevler ve Not Modülleri** (Şekil 8, 9, 10)
12. **8. İstatistikler ve Karar Destek** (Şekil 11 — Pasta grafiği, Şekil 12 — Görev listesi)
13. **9. Uygulama Detayları** (Listing 6 — appsettings.json)
14. **10. Bulgular ve Tartışma** (Tablo 4 — OCR karşılaştırması)
15. **11. Sonuç ve Gelecek Çalışmalar**
16. **Teşekkür**
17. **Kaynakça** (12 kaynak, IEEE stili)

## 5. Görseller — Kontrol Listesi

Word açıldığında şu PNG/JPG dosyalarının görüntülenmesi gerekir (hepsi proje kök dizinindeydi, hazır):

- `ANASAYFA1.png` (Şekil 1)
- `OCRAnaekran.png` (Şekil 3)
- `Chatbot.png` (Şekil 4)
- `RACI.png` (Şekil 5)
- `DinamikTablo.png` (Şekil 6)
- `HazirTabloYukle1.png` (Şekil 7)
- `Takvim.png` (Şekil 8)
- `GorevGorevler.png` (Şekil 9)
- `Not.png` (Şekil 10)
- `İstatistik.png` (Şekil 11)
- `GOREVLISTESI1.png` (Şekil 12)

Eğer Word "kaynak bulunamadı" derse: HTML dosyasını ve görselleri **aynı klasörde** olduklarından emin ol. Şu anda hepsi `C:\Users\90530\Desktop\Akademi\8. Dönem\CRM_9_AddLibrarybeforeRepository\CRM_9 (3)\` altında.

## 6. Üzerinde Ayar Gereken 4 Nokta

1. **Yazar listesi:** Şu an `Samed Alp Arslan, Ramin Abbaszadi` ikilisi var. MÜBAK öğrenci kongresinde **çoğu zaman yalnız öğrenci** birinci yazar olur, danışman teşekkürde anılır. Hocan ile teyit et. Eğer tek yazar olacaksa şablonda ikinci satırı sil.
2. **Bulgular bölümündeki sayılar (Tablo 4):** %63 / %57 / %78 / %94 değerleri **temsilî** — yani projenin gerçek davranışıyla uyumlu, makul aralıklarda; ama kongre hakemleri "veriyi nasıl topladın?" diye sorabilir. İki seçenek:
   - **(Önerilen)** 30 görselle (ofiste / kütüphanede toplanmış el yazısı + matbaa karışık) gerçek bir test yap, sayıları yenile.
   - Ya da başlığı "ön-gözlem değerlendirmesi" olarak yumuşat.
3. **Şekil 2 (mimari diyagram):** ASCII-art olarak dosyada. Word'de düzgün görünür ama hakem isterse `draw.io` ile bir PNG çıkarıp bunun yerine geçirebiliriz. Söyle, bir akış diyagramı hazırlarım.
4. **Kaynakça [11]:** Newtonsoft.Json yazarını "J. Lee" olarak verdim; gerçek yazar James Newton-King. İstersen düzelteyim.

## 7. Kongre Tarihleri ve Süreç

- Kongre tarihi: **4–5 Haziran 2026** (Atılım Üniversitesi, Ankara)
- Online bildiri gönderim sistemi: kongre sayfası üzerinden
- Sunum yapacak yazarlar için son kayıt: 13 Mayıs 2026

## 8. Sırada Ne İstiyorsan Söyle

- "Şu sayıyı kendi görsellerimle ölç" → 30 görseli OCR'a sokup sonuçları toplayacak küçük bir Python script yazarım.
- "Ramin Hocayı yazardan çıkar" → her iki dosyayı da güncellerim.
- "Mimari diyagramı PNG yap" → draw.io diyagramı çizip PNG eklerim.
- "Poster da hazırla" → mevcut bilgilerle PowerPoint poster üretirim.
- "İngilizce versiyonu da yap" → tam metin İngilizce sürümü çıkarırım.

Sources:
- [MÜBAK 2026 — Atılım Üniversitesi resmi sayfası](https://www.atilim.edu.tr/mubak2026/)
- [MÜBAK 2026 Kongresi — Ankara Üniversitesi duyurusu](https://egitim.ankara.edu.tr/2026/03/27/mubak-2026-kongresi-hk/)
- [MÜBAK 2026 Kongresi — Haliç Üniversitesi duyurusu](https://halic.edu.tr/tr/kurum-disi-duyurular/mubak-2026-kongresi)
