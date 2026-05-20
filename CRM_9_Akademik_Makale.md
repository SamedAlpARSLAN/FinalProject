# Zaman Sayar: CRM Odaklı Görev, Takvim, Not, RACI ve OCR Destekli Operasyon Yönetimi Uygulamasının Akademik İncelemesi

Hazırlayan: Samed Alp Arslan

Danışman: Dr. Ramin Abbaszadi

Bu metin, 08.04.2026 tarihinde mevcut kod tabanı üzerinde yapılan doğrudan inceleme, mimari çözümleme, bağımlılık analizi ve konfigürasyon taraması esas alınarak hazırlanmış özgün bir bitirme projesi makale metnidir. Metin, projeyi sadece yüzeysel olarak tanıtmayı değil; sistemin mimari güçlerini, geliştirme tercihlerini, veri modelini, kullanılan teknolojileri, sınırlılıklarını ve gelecekteki gelişim yönlerini akademik bir dille tartışmayı amaçlamaktadır.

## Özet

Müşteri ilişkileri yönetimi alanında geliştirilen yazılım çözümleri, yalnızca müşteri kayıtlarını depolayan sistemler olmaktan çıkmış; görev yönetimi, zaman planlaması, iş sorumluluklarının dağıtımı, kurumsal not alma, analitik izleme ve karar desteği gibi birden fazla operasyonel süreci bir arada yürütebilen platformlara dönüşmüştür. Bu çalışmada, ASP.NET Core MVC tabanlı geliştirilen ve "Zaman Sayar" olarak adlandırılan bir web uygulaması akademik bakış açısıyla incelenmiştir. Uygulama; görev atama, alt görev yönetimi, takvim planlama, not ve ses kaydı alma, RACI tabanlı sorumluluk matrisleri oluşturma, dinamik tablo yapıları ile esnek veri saklama, Excel/CSV içeri aktarma ve dışa aktarma, istatistiksel görselleştirme, görselden görev üretimi için OCR destekli yardımcı işlevler ve doğal dil tabanlı salt okunur sohbet arayüzü gibi modülleri aynı çatı altında toplamaktadır.

Çalışma yöntemsel olarak bir kod tabanı incelemesidir. Dolayısıyla bu makalede kullanıcı deneyi, saha uygulaması veya nicel performans deneyi yerine; proje dizini, çözüm yapısı, denetleyiciler, modeller, veri tabanı bağlamları, görünüm dosyaları, Python tabanlı OCR betiği, Node.js tabanlı sohbet yardımcısı ve statik istemci varlıkları üzerinden sistematik bir çözümleme yapılmıştır. İnceleme sonucunda uygulamanın katmanlı mimari anlayışına sahip olduğu, görev ve operasyon yönetimi ekseninde anlamlı bir modülerlik sunduğu, OCR sürecine izlenebilirlik kazandırdığı ve sohbet yardımcısında güvenlik amaçlı salt okunurluk ilkesini benimsediği görülmüştür. Buna karşın kimlik doğrulama altyapısının veri tabanı ve paket seviyesinde hazır olmasına rağmen uygulama başlatma katmanında tam etkinleştirilmediği, otomatik test altyapısının bulunmadığı, esnek tablo yapılarının tip güvenliği açısından bazı tavizler doğurduğu ve OCR tarafında eğitilmiş bir adlandırılmış varlık tanıma modeli yerine kurallı alan çıkarma yaklaşımının kullanıldığı da saptanmıştır.

Elde edilen bulgular, projenin bitirme çalışması bağlamında teknik açıdan güçlü bir temel sunduğunu; özellikle görev koordinasyonu, zaman planlaması ve operasyonel veri takibi gerektiren küçük ve orta ölçekli yapılar için uygulanabilir bir prototip karakteri taşıdığını göstermektedir. Bununla birlikte çalışmanın akademik ve endüstriyel olgunluğunun artırılması için kimlik doğrulama, rol tabanlı yetkilendirme, test otomasyonu, API merkezli veri erişimi, kullanılabilirlik deneyleri ve daha gelişmiş bilgi çıkarma teknikleriyle desteklenmesi gerekmektedir.

Anahtar Kelimeler: CRM, ASP.NET Core MVC, görev yönetimi, OCR, RACI, doğal dil arayüzü, dinamik veri modeli, bitirme projesi

## 1. Giriş

Müşteri ilişkileri yönetimi literatürü, CRM kavramının yalnızca bir veri depolama ya da satış kayıt sistemi olmadığını; müşteriyi merkeze alan, süreçleri birbirine bağlayan ve organizasyonel bilgi akışlarını düzenleyen stratejik bir yapı olduğunu vurgulamaktadır (Payne ve Frow, 2005; Parvatiyar ve Sheth, 2001). Gerçek yaşam uygulamalarında ise bu stratejik çerçeve ancak operasyonel görevler, takvim planlaması, ekip içi sorumluluk paylaşımı, not yönetimi ve karar destek mekanizmaları tek bir iş akışında birleştirildiğinde somut değer üretebilmektedir. Özellikle küçük ekiplerde ve gelişim aşamasındaki organizasyonlarda farklı görevlerin farklı araçlara dağılması; veri bütünlüğünü, süreç görünürlüğünü ve izlenebilirliği zayıflatmaktadır.

Bu bitirme projesi, tam da bu dağınıklığı azaltma amacıyla tasarlanmış görünmektedir. Zaman Sayar adlı uygulama, klasik bir görev takip ekranının ötesine geçerek takvim yönetimi, serbest biçimli not tutma, sesli not kaydı, RACI sorumluluk matrisi, istatistiksel panolar, tablo tabanlı esnek veri saklama, dosya içeri aktarma ve görsellerden görev çıkarımı gibi birden fazla kabiliyeti aynı yapıda toplamaktadır. Bu bütünleşik yaklaşım, projenin yalnızca teknik bir uygulama değil; aynı zamanda operasyonel koordinasyon problemi için geliştirilmiş bir yazılım modeli olarak ele alınmasını mümkün kılmaktadır.

Bu makalenin temel amacı, sözü edilen sistemi akademik ölçekte tanımlamak ve değerlendirmektir. Bunu yaparken yalnızca "hangi sayfalar var" türünden yüzeysel bir tanıtımla yetinilmemiş; sistemin mimari tercihleri, veri akışları, modüller arası ilişkiler, kullandığı kütüphaneler, sağladığı katma değerler ve gelecekte iyileştirilmesi gereken noktalar birlikte ele alınmıştır. Çalışma sonucunda ortaya konan metin, bitirme projesi savunması, rapor yazımı ve makale uyarlaması için doğrudan kullanılabilecek bir akademik omurga sunmayı hedeflemektedir.

## 2. Kavramsal Çerçeve ve Literatür Temeli

### 2.1. CRM anlayışının operasyonel boyutu

Payne ve Frow (2005), CRM'i farklı temas noktalarını ve kurumsal süreçleri bütünleştiren stratejik bir çerçeve olarak ele almaktadır. Parvatiyar ve Sheth (2001) ise CRM'in disiplinlerarası bir uygulama alanı olduğunu, pazarlama, bilgi sistemleri ve süreç yönetiminin aynı çizgide birleşmesiyle anlam kazandığını belirtmektedir. Bu iki yaklaşım birlikte değerlendirildiğinde, etkin bir CRM uygulamasının sadece müşteri listesi tutması değil; ekip içindeki görev dağılımını, takip süreçlerini, notları, teslim tarihlerini ve karar destek verilerini aynı iş akışında yönetebilmesi beklenir. İncelenen proje tam da bu noktada önem kazanmaktadır; çünkü sistem, müşteri ilişkileri ekseninde oluşabilecek operasyonel görevlerin planlanması ve takibini merkezi bir yapıda toplamaya yönelmektedir.

### 2.2. Web uygulaması mimarisi ve veri sürekliliği

ASP.NET Core MVC, model-görünüm-denetleyici ayrımını koruyarak web uygulamalarında bakımı kolay, katmanlı ve test edilebilir yapılar kurmaya imkân vermektedir (Microsoft, t.y.-a). Entity Framework Core ise ilişkisel veri tabanlarıyla nesne yönelimli alan modelleri arasında köprü kurarak veri erişim kodunun daha yönetilebilir hale gelmesini sağlamaktadır (Microsoft, t.y.-b). Zaman Sayar projesinin bu iki teknolojiyi birlikte kullanması, arayüz mantığı ile veri erişim katmanının birbirinden ayrılmasına yardımcı olmuş; böylece görev, not, takvim ve tablo gibi farklı işlevlerin aynı platformda ama göreli olarak modüler biçimde geliştirilmesine zemin hazırlamıştır.

### 2.3. OCR destekli bilgi çıkarma

Optik karakter tanıma teknolojileri, belgelerden veya ekran görüntülerinden metin elde etmeyi hedefleyen uzun soluklu bir araştırma alanıdır. Tesseract motorunun belge analizi literatüründe yer alan klasik yaklaşımlardan biri olduğu ve günümüzde de yaygın biçimde kullanıldığı bilinmektedir (Smith, 2007; Tesseract OCR, t.y.). EasyOCR ise modern derin öğrenme tabanlı hazır OCR kütüphanelerinden biri olarak pratik çoklu dil desteği ve hızlı bütünleştirme avantajları sunmaktadır (JaidedAI, 2024). İncelenen projede bu iki yaklaşımın birlikte kullanılması dikkat çekicidir. Ancak burada önemli bir akademik tespit sunulmalıdır: sistem, OCR sonrasında doğrudan eğitilmiş bir NER modeli çalıştırmamakta; elde edilen metin üzerinde kurallı alan ayıklama yapmaktadır. Dolayısıyla bu modülü "hibrit OCR ve kurallı bilgi çıkarma" olarak tanımlamak teknik açıdan daha doğrudur.

### 2.4. RACI ve sorumluluk dağıtımı

RACI matrisi; bir görev ya da süreçte kimin sorumlu, hesap verebilir, danışılan ve bilgilendirilen olduğunu gösteren pratik bir sorumluluk dağıtımı aracıdır. Organizasyonel belirsizliği azaltma, rol çakışmalarını görünür kılma ve süreç netliği sağlama açısından özellikle proje yönetimi ve operasyonel koordinasyon alanlarında kullanılmaktadır (AASHTO TAM Guide, t.y.). Bu projede RACI'nin yalnızca statik bir çizelge olarak değil; yorum, ilerleme, filtreleme ve özetleme işlevleriyle desteklenen etkileşimli bir modüle dönüştürülmüş olması, sistemin ayırt edici yönlerinden biridir.

### 2.5. Gerçek zamanlı etkileşim ve istemci tarafı deneyimi

Sohbet arayüzünde Express.js ve Socket.IO kullanılması, istemci ile sunucu arasında düşük gecikmeli iletişim kurulmasını kolaylaştırmaktadır (Express.js, t.y.; Socket.IO, t.y.). Tarayıcı tarafında MediaRecorder API kullanılarak sesli not kaydı alınabilmesi ve localStorage ile istemci durumunun korunması ise modern web platformunun sunduğu yerel kabiliyetlerden yararlanıldığını göstermektedir (MDN Web Docs, t.y.-a; MDN Web Docs, t.y.-b). Bu tercih, projeyi sadece veri girilen bir form koleksiyonu olmaktan çıkarıp daha yaşayan ve kullanıcı davranışına tepki veren bir arayüze taşımaktadır.

## 3. Araştırma Yöntemi ve İnceleme Yaklaşımı

Bu çalışma, nicel bir deney ya da anket araştırması değil; uygulamalı yazılım geliştirme ürününün kod tabanı temelli akademik incelemesidir. İnceleme kapsamında çözüm dosyası, proje referansları, paket bağımlılıkları, `Program.cs` başlatma akışı, denetleyiciler, modeller, Entity Framework bağlamı, migration dosyaları, Razor görünümleri, CSS ve JavaScript varlıkları, Python OCR servisi ve Node.js sohbet modülü birlikte değerlendirilmiştir. Analiz sırasında sistemin fiilen ne yaptığı ile arayüzde ne vaat ettiği birbirinden ayrılarak okunmuş; bu sayede teknik gerçeklik ile sunum dili arasındaki farklar da ortaya konmuştur.

Metodolojik olarak dört katmanlı bir inceleme yapılmıştır. Birinci katman, çözümün mimari yapısı ve proje ayrımlarına odaklanan yapısal analizdir. İkinci katman, modüller ve denetleyiciler üzerinden işlevsel kapsamı belirleyen davranışsal analizdir. Üçüncü katman, veri modelleri ve ilişki tanımları üzerinden veri tutarlılığını inceleyen veri analizi katmanıdır. Dördüncü katman ise dış bağımlılıklar, OCR betiği, sohbet modülü ve istemci tarafı davranışları üzerinden teknolojik entegrasyon değerlendirmesidir. Bu yöntem, doğrudan kod tabanı üzerinden akademik yorum üretilmesini mümkün kılmıştır.

İnceleme sırasında çözüm dosyası üzerinde derleme doğrulaması da denenmiştir. Ancak `dotnet build` komutu, `CRM.Utility.csproj` çevresinde oluşan restore path-walk probleminden dolayı tamamlanamamıştır. Komut çıktılarında doğrudan bir C# derleme hatası listelenmemiş olsa da derleme sürecinin bu ortamda temiz biçimde sonuçlanamaması, projenin son teslim öncesinde sıfır ortamda yeniden derlenmesi ve adım adım doğrulanması gerektiğini göstermektedir. Bununla birlikte projede otomatik test altyapısına rastlanmamıştır. Dolayısıyla bu makaledeki değerlendirmeler, esas olarak statik inceleme ve mimari yorum üzerine kuruludur.

Tablo 1. Teknoloji yığını ve projedeki rolleri

| Katman | Kullanılan teknoloji | Kod tabanındaki karşılığı | Temel rol |
|---|---|---|---|
| Sunum katmanı | ASP.NET Core MVC, Razor Views, Bootstrap, özel CSS/JS | `Program.cs`, `Views`, `wwwroot` | Sunucu taraflı sayfa üretimi ve kullanıcı etkileşimi |
| İş mantığı | C# controller yapısı | `Controllers` klasörü | Modüller arası akış kontrolü ve CRUD işlemleri |
| Veri erişimi | Entity Framework Core, SQL Server | `ApplicationDbContext`, `appsettings.json` | Kalıcı veri saklama ve ilişkisel model yönetimi |
| Kimlik altyapısı | ASP.NET Core Identity tabanlı veri modeli | `IdentityDbContext<IdentityUser>`, NuGet paketleri | Güvenlik altyapısına hazır zemin, ancak tam etkin değil |
| OCR katmanı | Python, Tesseract, EasyOCR, Pillow, pytesseract | `Python/ocr_to_task.py`, `requirements.txt` | Görselden metin çıkarımı ve görev alanları ayıklama |
| Dosya entegrasyonu | EPPlus | `DynamicTablesController`, proje paketleri | Excel okuma ve dışa aktarma |
| Görselleştirme | Chart.js | İstatistik ve RACI görünümleri | Grafik tabanlı analiz sunumu |
| Sohbet yardımcısı | Node.js, Express, Socket.IO, MSSQL | `NodeBot` klasörü | Salt okunur doğal dil sorgulama katmanı |

## 4. Sistemin Genel Mimari Yapısı

Kod tabanı, dört ana .NET projesi etrafında örgütlenmiştir: web katmanını barındıran ana uygulama, veri erişim katmanı, alan modelleri ve yardımcı kütüphane katmanı. Bu yapı, sınıfların tek bir büyük proje içinde toplanması yerine sorumluluklara göre ayrılması bakımından olumlu bir tasarım tercihidir. Web uygulaması kullanıcı taleplerini denetleyiciler üzerinden alırken, veri tarafındaki işlemler `ApplicationDbContext` aracılığıyla SQL Server üzerinde gerçekleştirilmektedir. Alan nesneleri ayrı bir model kütüphanesinde tutulduğundan, veri ve arayüz katmanları arasındaki bağımlılık daha okunabilir hale gelmiştir.

Mimariyi farklı kılan nokta, C# tabanlı çekirdek yapının iki yardımcı teknoloji ile desteklenmesidir. Birinci yardımcı teknoloji Python OCR servisi, ikincisi ise Node.js tabanlı sohbet sunucusudur. Python servisi, görsel yükleme sürecinden sonra çalıştırılmakta ve çıkarılan bilgileri görev atama ekranına doldurulabilir alanlar olarak geri döndürmektedir. Node.js modülü ise ayrık bir sohbet mantığı taşıyarak veritabanını okuyabilen, ancak veri yazamayan bir sorgu arayüzü sunmaktadır. Bu hibrit yapı, tek dilli bir mimarinin sadeliğinden biraz uzaklaşmakla birlikte, işlevsel olarak projeye özgün bir değer katmaktadır.

Projenin yapısal ölçeği de kayda değerdir. İnceleme sırasında kaynak kod seviyesinde 10 denetleyici, 15 alan modeli veya görünüm modeli, 52 Razor görünümü, 7 JavaScript dosyası, 3 CSS dosyası ve 1 Python OCR betiği tespit edilmiştir. Harici kütüphaneler, `node_modules`, `bin` ve `obj` klasörleri dışarıda tutulduğunda toplam kaynak satır sayısı 16.672 seviyesindedir. Bu hacim, projenin bitirme çalışması ölçeğinde yalnızca fikir aşamasında kalmadığını; anlamlı bir uygulama bütününe dönüştüğünü göstermektedir.

Tablo 2. Kod tabanının nicel özeti

| Ölçüt | Değer |
|---|---|
| C# proje sayısı | 4 |
| Denetleyici sayısı | 10 |
| Model ve viewmodel dosyası | 15 |
| Razor görünüm sayısı | 52 |
| JavaScript dosyası | 7 |
| CSS dosyası | 3 |
| Python betiği | 1 |
| Toplam kaynak satırı | 16.672 |
| C# satır sayısı | 7.549 |
| Razor satır sayısı | 4.736 |
| JavaScript satır sayısı | 1.839 |
| CSS satır sayısı | 1.937 |
| Python satır sayısı | 611 |

## 5. Veri Katmanı ve Veri Modeli

Uygulamanın veri omurgası `ApplicationDbContext` sınıfı ile kurulmuştur. Bu sınıfın `IdentityDbContext<IdentityUser>` sınıfından türemesi önemli bir ipucudur; çünkü bu tercih, sistemin kimlik doğrulama ve kullanıcı yönetimi için ASP.NET Core Identity ekosistemine uygun tasarlandığını göstermektedir. Ancak başlatma tarafında `AddAuthentication`, `AddIdentity` veya `UseAuthentication` benzeri çağrı zincirlerinin etkinleştirilmediği görülmektedir. Bu durum, veritabanı şemasının güvenlik odaklı olarak hazırlandığını; buna karşın kullanıcı girişi ve rol tabanlı yetkilendirme akışlarının henüz tamamlanmadığını düşündürmektedir. Akademik açıdan bu, proje olgunluğunun önemli ama tamamlanmamış bir bileşenidir.

Veri modelinin dikkate değer yönlerinden biri, hem katılık hem esneklik barındıran hibrit bir yapı kurmasıdır. Görev atamaları, takvim görevleri, notlar, RACI tahtası elemanları ve OCR günlükleri gibi ana iş nesneleri klasik ilişkisel tablo mantığı ile modellenmiştir. Buna karşın `DynamicTableDefinition` ve `DynamicTableData` ile `UploadedTable` ve `UploadedRow` ikilileri, kullanıcı tanımlı veya dosyadan gelen verilerin önceden sabitlenmemiş kolonlarla saklanabilmesine imkân vermektedir. Bu tercih, uygulamayı farklı operasyonel senaryolara uyarlama konusunda güçlendirirken; veri tiplerinin katılığını azaltmakta ve iş kurallarının veritabanı düzeyinde güvence altına alınmasını sınırlandırmaktadır.

İlişki tanımları genel olarak kontrollü bir yaklaşım sergilemektedir. `TaskItem` varlığında alt görev yapısı için öz ilişkili bir model kurulmuş ve silme davranışı kısıtlanmıştır. `DynamicBoardItem` ile `DynamicBoardComment` arasında kademeli silme ilişkisi bulunurken, `OcrTaskLog` ile `TaskAssignment` arasında bağlı kaydın silinmesi durumunda yabancı anahtarın `null` olmasına izin veren daha temkinli bir politika izlenmiştir. Bu seçim, OCR kayıtlarının bir denetim izi olarak korunması bakımından isabetlidir.

Tablo 3. Temel veri varlıkları ve işlevleri

| Varlık | Temel amaç | Dikkat çeken özellik |
|---|---|---|
| TaskAssignment | Ayrıntılı görev atamalarını tutmak | Atayan, atanmış kişi, öncelik, durum, takip notları ve OCR bağlantısı |
| TaskItem | Genel görev ve alt görev yönetimi | Öz ilişkili alt görev yapısı, soft delete, hatırlatma ve RACI metni |
| CalendarTask | Tarih bazlı planlama | Gün, hafta ve ay görünümlerinde kullanılabilen takvim verisi |
| Note | Metin ve sesli not saklama | Yüklenen veya tarayıcıda kaydedilen ses dosyası desteği |
| DynamicBoardItem | RACI tabanlı görev kartı | R, A, C, I rolleri, ilerleme durumu ve yorumlar |
| DynamicBoardComment | RACI kartlarına yorum eklemek | Görev üzerinde bağlamsal iletişim kurma |
| DynamicTableDefinition | Kullanıcı tanımlı tablo şeması | Kolonların serbest biçimde tanımlanabilmesi |
| DynamicTableData | Dinamik tablolardaki satır verisi | JSON tabanlı esnek veri saklama |
| UploadedTable | Dış dosyadan gelen tablo tanımı | Excel veya CSV yüklemelerinin üzeri kaplanmış temsili |
| UploadedRow | İçeri aktarma sonucu oluşan satır | Dışa aktarma ve satır düzeyi güncelleme desteği |
| OcrTaskLog | OCR sürecinin izlenebilirliği | Ham metin, güven puanı, motor bilgisi ve görsel yolu |

## 6. Fonksiyonel Modüllerin Analizi

### 6.1. Görev atama modülü

`TaskAssignmentController`, sistemin en ayrıntılı iş kaydı yapılarından birini yönetmektedir. Bu modülde sadece bir görevin başlığı veya açıklaması değil; atanmış kişi, atayan kişi, görev içeriği, kategori, öncelik, durum, toplantı yeri, takip notları ve bitiş tarihi gibi operasyonel karar vermeyi kolaylaştıracak birçok alan birlikte tutulmaktadır. Bu sayede modülün klasik "to-do list" anlayışından ziyade yarı yapılandırılmış kurumsal görev kaydına yaklaştığı söylenebilir. Ayrıca OCR ile otomatik görev oluşturma akışı da bu modülle bağlantılı olduğundan, sistemin diğer bileşenleriyle kesişim noktası yüksektir.

### 6.2. Görev ve alt görev modülü

`TaskController` tarafında yönetilen `TaskItem` yapısı, görevlerin daha hafif ama daha hiyerarşik bir katmanını temsil etmektedir. Burada alt görev ilişkileri, tamamlama durumu, hatırlatma zamanı ve opsiyonel RACI bilgisi gibi alanlar yer almaktadır. Dikkat çekici teknik tercih, kayıtların sert şekilde silinmesi yerine `soft delete` mantığının kullanılmasıdır. Bu yaklaşım, veri kaybını azaltma ve kayıt geçmişini daha kontrollü yönetme bakımından yararlıdır. Bununla birlikte soft delete kullanımına rağmen bunun uygulama çapında ne kadar tutarlı filtrelendiği gelecekte test edilmelidir.

### 6.3. Takvim modülü

`CalendarController`, ay, hafta ve gün bazlı görünümler sunarak görevleri yalnızca liste şeklinde değil; zaman ekseni üzerinde de izlenebilir hale getirmektedir. Operasyonel işlerin yalnızca atanması değil, hangi tarihte ne yoğunlukta birikerek ilerlediğinin de görülebilmesi CRM mantığında önemli bir ihtiyaçtır. Bu modülün istatistik ekranlarıyla birlikte düşünülmesi, projede zaman yönetimi ile performans görünürlüğü arasında mantıklı bir ilişki kurulduğunu göstermektedir.

### 6.4. Not ve ses kaydı modülü

`NoteController` ve ilgili görünümler, uygulamaya kullanıcı merkezli bir esneklik kazandırmaktadır. Notlar yalnızca yazı olarak değil; yüklenen ses dosyası veya tarayıcıda canlı kayıt alınarak da tutulabilmektedir. MediaRecorder API kullanımı sayesinde istemci tarafında sesin doğrudan kaydedilmesi, klasik web form deneyimini zenginleştiren pratik bir özelliktir (MDN Web Docs, t.y.-a). Bu modülün özellikle toplantı takibi, kısa saha notları veya sonradan göreve dönüştürülebilecek dağınık bilgi parçacıkları için değerli olduğu düşünülebilir.

### 6.5. Dinamik tablo ve dosya entegrasyonu

Projede iki farklı esnek veri yönetimi damarı vardır. Birincisi, kullanıcının sıfırdan şema tanımlayabildiği `DynamicTable` yapısı; ikincisi ise CSV veya Excel dosyalarından veri alabilen `DynamicTables` modülüdür. EPPlus kullanılarak Excel dosyalarının işlenmesi ve tekrar dışa aktarılması, uygulamanın kurumsal günlük iş akışlarıyla uyumunu artırmaktadır (EPPlus Software, t.y.). Bu modüller, proje kapsamında en yüksek uyarlanabilirliği sağlayan kısımlardandır. Ancak tam da bu esneklik sebebiyle veri doğrulama, zorunlu alan denetimi ve tip güvenliği gibi konular ilave geliştirme ihtiyacı doğurmaktadır.

### 6.6. RACI tabanlı dinamik tahta

`DynamicBoardController`, projenin en belirgin özgünlük alanlarından biridir. Burada RACI rollerine sahip görev kartları oluşturulabilmekte, yorumlar eklenebilmekte, belirli roller üzerinden filtreleme yapılabilmekte, kullanıcı bazlı RACI özetleri alınarak rol dağılımları incelenebilmektedir. RACI'nin sadece sabit bir tablo olarak değil; yorum, filtre, görselleştirme ve görev takibi ile genişletilmesi, bu modülü klasik proje yönetimi ekranlarından ayıran noktadır. Bu yapının ekip içi rol belirsizliğini azaltma potansiyeli yüksektir.

### 6.7. İstatistik ve görselleştirme

`StatisticsController` ve ilgili Razor görünümleri, görev tamamlama oranı, tarih bazlı yoğunluk ve kategori dağılımları gibi bilgileri tablolar ve grafikler halinde sunmaktadır. Chart.js kullanımı, istemci tarafında hafif ama etkili grafikler oluşturmak için uygun bir tercihtir (Chart.js, t.y.). Bu modüller, uygulamanın yalnızca veri kaydeden değil; kayıtlı veriyi yorumlamaya yardım eden bir karakter taşıdığını göstermektedir. Analitik bakış açısının projeye dahil edilmiş olması, bitirme projesi kapsamında değerli bir artıdır.

Tablo 4. Uygulamanın ana modülleri ve sağladığı operasyonel katkı

| Modül | Temel işlev | Operasyonel katkı |
|---|---|---|
| Görev atama | Ayrıntılı görev kaydı ve takip | Sorumluluk, öncelik ve teslim bilgilerini merkezileştirme |
| Görev ve alt görev | Hiyerarşik iş parçacıkları | Küçük adımlarla ilerleme ve görev parçası takibi |
| Takvim | Günlük, haftalık ve aylık plan | Zaman ekseninde iş yükünü görünür kılma |
| Not yönetimi | Metin ve sesli not | Gayriresmî bilgiyi kalıcı bilgiye dönüştürme |
| Dinamik tablo | Kullanıcı tanımlı veri saklama | Değişen ihtiyaçlara hızlı uyum |
| Dosya içeri aktarma | CSV/Excel yükleme ve dışa aktarma | Harici veriyi sisteme dahil etme |
| RACI tahta | Rol tabanlı sorumluluk yönetimi | Görev sahipliği ve ekip koordinasyonunu netleştirme |
| İstatistik | Grafik ve oran bazlı analiz | Karar desteği ve performans görünürlüğü |
| OCR | Görselden görev üretme | Manuel veri girişini azaltma |
| Sohbet yardımcısı | Doğal dille veri sorgulama | Bilgiye erişimi hızlandırma |

## 7. OCR Destekli Görev Üretim Süreci

Projenin en yenilikçi bileşenlerinden biri, görsel üzerinden görev oluşturma akışıdır. `CreateFromImage` sayfası üzerinden kullanıcı bir ekran görüntüsü veya fotoğraf yüklediğinde, C# tarafındaki servis Python betiğini çağırarak OCR sürecini başlatmaktadır. Python tarafında görsel önce bir dizi ön işleme tabi tutulmakta; gri tonlama, keskinleştirme, eşikleme ve büyütme gibi varyantlar üretilmektedir. Ardından hem Tesseract hem EasyOCR motorları kullanılarak farklı aday metinler üretilmekte, bu adaylar bir puanlama mantığıyla karşılaştırılmakta ve en uygun sonucun seçilmesi hedeflenmektedir. Bu yapı, tek motorlu OCR denemelerine göre daha dayanıklı bir yaklaşımdır.

Ancak akademik açıklama açısından burada net olunması gerekir. Arayüzde "OCR + basit NER" ifadesi yer alsa da kod seviyesinde eğitilmiş bir adlandırılmış varlık tanıma modeli bulunmamaktadır. Bunun yerine OCR ile elde edilen ham metin üzerinde kural temelli alan çıkarma işlemleri uygulanmaktadır. Tarih, atanmış kişi, atayan kişi ve görev içeriği benzeri alanlar; belirli anahtar kelimeler, satır ayrıştırma mantığı ve biçimsel ipuçları yardımıyla tespit edilmektedir. Bu nedenle modülü "OCR tabanlı yarı yapılandırılmış görev alan ayıklama" biçiminde adlandırmak daha bilimsel ve daha gerçekçi bir tanımdır.

Bu modülü değerli kılan bir diğer unsur, `OcrTaskLog` adlı günlükleme yapısıdır. Ham OCR metni, kullanılan motor, güven puanı ve oluşturulan görev ile bağlantı bilgisi ayrı bir tabloda saklanmaktadır. Bu tercih, yalnızca hata ayıklama açısından değil; veri kökeni ve denetim izi bakımından da güçlüdür. Akademik olarak bakıldığında, sistemin sadece bir sonuç üretmesi değil; o sonuca hangi OCR çıktılarıyla vardığının izlenebilmesi önemli bir olgunluk göstergesidir.

Tablo 5. OCR modülü iş akışının akademik çözümlemesi

| Aşama | Gerçekleşen işlem | Değerlendirme |
|---|---|---|
| Görsel kabul | Kullanıcı fotoğraf veya ekran görüntüsü yükler | Kullanımı pratikleştiren doğrudan giriş noktası |
| Ön işleme | Gri tonlama, keskinleştirme, eşikleme, büyütme | Farklı görsel koşullarında metin ayıklamayı güçlendirir |
| Çift motorlu OCR | Tesseract ve EasyOCR aday metin üretir | Dayanıklılık ve doğruluk için hibrit yapı sunar |
| Sonuç puanlama | Adaylar uygunluk mantığıyla karşılaştırılır | Basit ama etkili seçim mekanizması |
| Alan çıkarma | Tarih, kişi ve görev metni kurallarla ayıklanır | NER değil, kurallı bilgi çıkarma yaklaşımıdır |
| Günlükleme | Ham metin ve güven puanı saklanır | İzlenebilirlik ve denetim izi kazandırır |

## 8. Sohbet Yardımcısı ve Doğal Dil Tabanlı Sorgulama

Node.js tabanlı sohbet modülü, projenin ikinci belirgin özgünlük alanıdır. Bu modülde Express.js ile HTTP sunucusu kurulmuş, Socket.IO ile istemci ve sunucu arasında gerçek zamanlı mesajlaşma sağlanmış ve veritabanına `mssql` ile `msnodesqlv8` bağlantısı kurulmaktadır. Uygulamanın bu katmanı, tablo şemalarını `INFORMATION_SCHEMA` üzerinden okuyabilmekte ve kullanıcının doğal dille yazdığı istemleri belirli modüllere yönlendirmektedir. Takvim, görev atama, not, RACI, dinamik tablo ve yüklenen tablolar için farklı profil mantıkları tanımlandığı görülmektedir.

Teknik açıdan en olumlu noktalardan biri, sohbet yardımcısının yazma niyeti taşıyan komutları reddetmesidir. Sistem, açıkça salt okunur davranmak üzere tasarlanmış; kullanıcıdan gelen "sil", "ekle", "güncelle" benzeri istemleri veri değiştirme riski taşıdığı için işlemez hale getirmiştir. Bu tasarım, doğal dil arayüzlerinin güvenlik problemi yaratabildiği durumlarda akılcı bir sınırlama örneğidir. Veriye kolay erişim ile veri bütünlüğünü koruma arasında dikkatli bir denge kurulmuştur.

İstemci tarafında sohbet kutusunun durumunun `localStorage` üzerinde korunması, önceki mesajların yeniden yüklenebilmesi ve hazır komut şablonlarının sunulması gibi ayrıntılar, modülün salt bir teknik gösteri olmaktan ziyade kullanılabilirlik odaklı olarak düşünüldüğünü göstermektedir (MDN Web Docs, t.y.-b). Buna karşın sistemin belirli sorgular için ID veya tarih istemesi, esnekliği bir miktar sınırlamaktadır. Yine de bitirme projesi ölçeğinde düşünüldüğünde, modülü güvenli ve kontrollü bir kapsama oturtmak teknik olarak doğru bir tercihtir.

## 9. Arayüz, Kullanılabilirlik ve Görselleştirme Katmanı

Kullanıcı arayüzü, sunucu taraflı Razor sayfaları üzerine kurulu olmakla birlikte statik bir form koleksiyonu görünümünde değildir. Sol yan menü, üst gezinme çubuğu, açılır rehber metinleri, günlük plan paneli, tema değiştirme ve sohbet penceresi gibi yardımcı bileşenlerle daha zengin bir etkileşim yapısı kurulmuştur. Özel CSS dosyasının kayda değer büyüklükte olması, uygulamanın varsayılan framework görünümüyle yetinmeyip kendine özgü bir görsel katman oluşturmaya çalıştığını göstermektedir.

Bununla birlikte kullanıcı talebinde de belirtildiği üzere ön yüz katmanının tamamen nihai hale gelmediği izlenimi mevcuttur. Kod tabanı fonksiyonel zenginlik bakımından güçlü olsa da, akademik ve ürünsel olgunluk açısından arayüzün iki konuda geliştirilmeye açık olduğu söylenebilir. Birincisi, bileşenler arası görsel bütünlüğün sistematik kullanılabilirlik testleriyle desteklenmesi gerekmektedir. İkincisi, bazı istemci akışlarının daha modern veri üretim yöntemleriyle güçlendirilmesi yararlı olacaktır. Örneğin günlük plan panelinin ayrıntılı veriyi bir JSON API yerine başka bir HTML sayfasını çekip tablo olarak ayrıştırarak üretmesi, kısa vadede pratik bir çözüm olsa da uzun vadede bakım ve performans açısından zayıf bir yaklaşımdır.

Yine de bu durum, projenin değersiz olduğunu değil; önce işlevselliğin kurulduğunu ve arayüz olgunlaştırma aşamasının hâlâ açık olduğunu göstermektedir. Bitirme projelerinde sık görülen durum budur: çekirdek iş mantığı önce oturtulur, sonra estetik, akıcılık ve deney iyileştirmeleri derinleştirilir. Bu projede de aynı doğal gelişim çizgisi görülmektedir.

## 10. Bulgular, Güçlü Yönler ve Sınırlılıklar

Kod tabanı incelemesi sonucunda proje için beş temel güçlü yön tespit edilmiştir. İlk olarak, sistem farklı operasyonel ihtiyaçları tek çatı altında birleştirmektedir. Görev, takvim, not, RACI, OCR ve sohbet arayüzü gibi modüller birbirinden tamamen kopuk değil; aynı uygulama mantığı içerisinde bir araya gelmektedir. İkinci olarak, katmanlı yapı ve ayrı proje kütüphaneleri, geliştirmenin göreli olarak düzenli ilerlediğini göstermektedir. Üçüncü olarak, OCR günlükleme mantığı ve salt okunur sohbet yardımcısı gibi tercihler, proje sahibinin sadece özellik eklemekle yetinmeyip güvenilirlik ve denetim izi konularına da dikkat ettiğini göstermektedir. Dördüncü olarak, dinamik tablo ve dosya entegrasyonu modülleri gerçek dünya veri çeşitliliğine uyum sağlama potansiyeli sunmaktadır. Beşinci olarak ise istatistiksel grafikler ve rol dağılımı özetleri, uygulamanın yalnızca veri toplamakla kalmayıp karar destek görevi de üstlenmesini sağlamaktadır.

Buna karşın sınırlılıklar da açık biçimde görülmektedir. Kimlik doğrulama altyapısının veri modeli ve paketler düzeyinde hazırlandığı halde uygulama boru hattında etkinleştirilmemesi, güvenlik olgunluğu açısından en önemli açıktır. Otomatik testlerin olmayışı, yeni özellik ekleme sürecinde regresyon riskini artırmaktadır. Dinamik veri saklama yapılarında kolon ve satırların JSON odaklı yürütülmesi, esneklik sağlasa da tip denetimini zayıflatmaktadır. OCR tarafında kurallı bilgi çıkarmaya dayalı yapının, farklı belge biçimlerinde doğruluk kaybı yaşama ihtimali vardır. Son olarak arayüz katmanında fonksiyonel zenginlik bulunmakla birlikte kullanılabilirlik deneyleri ve görsel bütünlük çalışmaları henüz akademik olgunluk seviyesinde belgelenmemiştir.

Bu sonuçlar, projenin değerini azaltmaktan çok doğru konumlandırılmasına yardım etmektedir. Zaman Sayar, tamamlanmış bir kurumsal ürün olarak değil; ciddi ölçüde geliştirilmiş, modüler düşünülmüş, uygulama mantığı büyük oranda oturmuş ve yüksek gelişim potansiyeline sahip bir bitirme projesi olarak okunmalıdır. Akademik bakımdan en doğru ifade budur.

Tablo 6. Mimari güçler ve iyileştirme alanları

| Başlık | Gözlenen durum | Akademik yorum |
|---|---|---|
| Modülerlik | Controller ve proje ayrımı net | Sürdürülebilir geliştirme için olumlu |
| İşlevsel kapsam | Görev, takvim, not, RACI, OCR, chatbot bir arada | Bitirme projesi için yüksek kapsamlılık |
| Veri izlenebilirliği | OCR günlükleri mevcut | Denetim izi ve hata analizi için güçlü |
| Güvenlik | Identity altyapısı hazır, ancak etkin değil | Üretim kullanımı öncesi tamamlanmalı |
| Test edilebilirlik | Otomatik test bulunmuyor | Regresyon riskini artırıyor |
| Veri esnekliği | Dinamik tablolar ve JSON satırlar var | Uyarlanabilir ama tip güvenliği sınırlı |
| Akıllı yardımcı | Salt okunur sohbet modülü var | Güvenli sınırlandırma açısından başarılı |
| Arayüz olgunluğu | Fonksiyonel olarak zengin, görsel olarak geliştirilebilir | Kullanıcı deneyimi çalışmaları ile desteklenmeli |

## 11. Sonuç ve Gelecek Çalışmalar

Bu makalede incelenen Zaman Sayar projesi, bitirme çalışması bağlamında kayda değer olgunluk gösteren bir CRM odaklı operasyon yönetimi uygulamasıdır. Sistem; görev kaydı, takvim planlama, not alma, sorumluluk dağıtımı, tablo yönetimi, veri görselleştirme, OCR ile bilgi çıkarma ve sohbet yardımcısı gibi birbirinden farklı ama operasyonel olarak ilişkili işlevleri tek bir platformda toplamayı başarmıştır. Bu yönüyle proje, yalnızca teknik bir uygulama ödevinden daha fazlasıdır; farklı iş akışlarını tek merkezde düzenleme amacı taşıyan anlamlı bir yazılım tasarımı olarak okunabilir.

Çalışmanın akademik açıdan en önemli sonucu, projenin özgünlüğünün yalnızca kullanılan teknolojilerde değil; bu teknolojilerin bir araya getirilme biçiminde yattığını göstermesidir. ASP.NET Core MVC, Entity Framework Core, SQL Server, Python OCR ve Node.js sohbet katmanı tek başlarına yaygın teknolojilerdir. Ancak bunların görev takibi, RACI yönetimi, esnek veri girişi ve OCR destekli otomasyon ekseninde bir araya getirilmesi, projeye ayırt edici bir karakter kazandırmıştır. Bu durum, bitirme projesi değerlendirmelerinde özellikle önemsenen "entegrasyon becerisi" ve "probleme uygun çözüm üretme" ölçütleri açısından projeyi güçlü kılmaktadır.

Bundan sonraki gelişim aşamasında dört alanın öncelikli olduğu düşünülmektedir. Birinci alan, güvenlik ve kullanıcı yönetimidir. Kimlik doğrulama, rol tabanlı yetkilendirme ve oturum politikalarının tamamlanması, sistemi daha profesyonel hale getirecektir. İkinci alan, yazılım kalitesi süreçleridir. Birim testleri, entegrasyon testleri ve senaryo tabanlı doğrulama adımları, projeyi sadece çalışan değil; güvenilir şekilde sürdürülebilen bir yapıya dönüştürecektir. Üçüncü alan, arayüz ve kullanıcı deneyimidir. Kullanıcı testleri, görev tamamlama süreleri ve hata noktalarının ölçülmesiyle arayüz daha sade, tutarlı ve olgun hale getirilebilir. Dördüncü alan ise akıllı bilgi çıkarma yetenekleridir. OCR sonrasında daha güçlü doğal dil işleme, belge sınıflandırma veya gerçek NER yaklaşımları eklenirse sistemin yarı otomatik görev üretme kapasitesi daha yüksek doğrulukla genişletilebilir.

Sonuç olarak, Zaman Sayar projesi teknik, fonksiyonel ve kavramsal açıdan savunulabilir bir bitirme projesidir. Henüz tamamlanmamış bazı kısımları bulunsa da çekirdek fikir, mimari omurga ve modül kapsamı yeterince güçlüdür. Bu nedenle proje, doğru yazılmış bir akademik raporla desteklendiğinde sadece bir uygulama tanıtımı olarak değil; operasyonel koordinasyon problemi için geliştirilmiş bütünleşik bir yazılım yaklaşımı olarak sunulabilir.

Tablo 7. Gelecek çalışmalar için önceliklendirilmiş yol haritası

| Öncelik | Geliştirme konusu | Beklenen etki |
|---|---|---|
| 1 | Kimlik doğrulama ve rol tabanlı yetkilendirme | Güvenlik ve kurumsal kullanıma uygunluk artışı |
| 2 | Birim ve entegrasyon testleri | Sürdürülebilirlik ve hata riskinin azalması |
| 3 | API tabanlı veri akışına geçiş | Arayüzün bakımı ve istemci esnekliği |
| 4 | OCR sonrasına daha gelişmiş NLP yaklaşımları eklenmesi | Otomatik alan çıkarma doğruluğunun artması |
| 5 | Kullanılabilirlik testleri ve görsel iyileştirme | Kullanıcı memnuniyeti ve benimsenme oranının artması |
| 6 | Raporlama ve dashboard derinliğinin artırılması | Karar destek niteliğinde güçlenme |

## Teşekkür

Bu çalışmanın oluşum ve olgunlaşma sürecinde bilgi, yönlendirme ve akademik desteklerini esirgemeyen danışmanım Dr. Ramin Abbaszadi'ye, projeye her geçen gün kattığı değer ve gösterdiği yapıcı katkılar için içten teşekkürlerimi sunarım. Ayrıca, projenin geliştirilme sürecine teknik ve akademik bakımdan önemli katkılar sağlayan Dr. Cemil Baki Kıyak, Öğr. Gör. Aslı Göncü ve Dr. Çağla Aksoy'a teşekkür ederim.

Mühendislik bakış açımın, mesleki vizyonumun ve teknik bilgi birikimimin gelişmesinde çok büyük emeği bulunan başta Eray Yağdereli, İclal Çetin Taş ve Mustafa Sami Cücen olmak üzere hayatımda iz bırakan kıymetli hocalarıma da en içten teşekkürlerimi sunarım. Bu çalışma, yalnızca teknik bir üretim sürecinin değil; aynı zamanda bu değerli isimlerin rehberliğiyle şekillenen bir öğrenme ve gelişim yolculuğunun da sonucudur.

## Kaynakça

Payne, A., ve Frow, P. (2005). A strategic framework for customer relationship management. Journal of Marketing, 69(4), 167-176. https://doi.org/10.1509/jmkg.2005.69.4.167

Parvatiyar, A., ve Sheth, J. N. (2001). Customer relationship management: Emerging practice, process, and discipline. Journal of Economic and Social Research, 3(2), 1-34. https://jesr.journal.fatih.edu.tr/article/view/24

Smith, R. (2007). An overview of the Tesseract OCR engine. Proceedings of the Ninth International Conference on Document Analysis and Recognition, 629-633. https://doi.org/10.1109/ICDAR.2007.4376991

Microsoft. (t.y.-a). Overview of ASP.NET Core MVC. Microsoft Learn. https://learn.microsoft.com/en-us/aspnet/core/mvc/overview?view=aspnetcore-9.0  Erişim tarihi: 08.04.2026.

Microsoft. (t.y.-b). Entity Framework Core. Microsoft Learn. https://learn.microsoft.com/en-us/ef/core/  Erişim tarihi: 08.04.2026.

JaidedAI. (2024). EasyOCR. GitHub. https://github.com/JaidedAI/EasyOCR  Erişim tarihi: 08.04.2026.

Tesseract OCR. (t.y.). Tesseract user manual. https://tesseract-ocr.github.io/tessdoc/  Erişim tarihi: 08.04.2026.

AASHTO TAM Guide. (t.y.). Use RACI to create a responsibility assignment. https://www.tamguide.com/how-to/6-5-3-use-raci-to-create-a-responsibility-assignment/  Erişim tarihi: 08.04.2026.

Express.js. (t.y.). Express web framework. https://expressjs.com/  Erişim tarihi: 08.04.2026.

Socket.IO. (t.y.). Socket.IO documentation. https://socket.io/docs/v4/  Erişim tarihi: 08.04.2026.

MDN Web Docs. (t.y.-a). MediaRecorder. https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder  Erişim tarihi: 08.04.2026.

MDN Web Docs. (t.y.-b). Window: localStorage property. https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage  Erişim tarihi: 08.04.2026.

Chart.js. (t.y.). Chart.js documentation. https://www.chartjs.org/docs/latest/  Erişim tarihi: 08.04.2026.

EPPlus Software. (t.y.). EPPlus features. https://epplussoftware.com/en/Developers/Features  Erişim tarihi: 08.04.2026.
