# G-Wolf Interactive — Sinematik Yeniden Tasarım

Tarih: 2026-11-30 · Branch: `redesign/cinematic` · Durum: taslak, onay bekliyor

## 1. Niyet

G-Wolf Interactive sitesi, Awwwards'a "Site of the Day" adayı olarak gönderilecek kalitede baştan tasarlanır.
Bakan kişinin ilk 10 saniyede "oha" demesi, sonra her bölümde bir kez daha şaşırması hedeflenir.
Site stüdyonun kendisini kanıtlar: mobil uygulama, oyun ve SaaS yapan bir ekibin teknik ve görsel çıtasını gösterir.

Başarı ölçütü: Awwwards jüri kriterlerinin her birinde (Tasarım %40, Kullanılabilirlik %30, Yaratıcılık %20, İçerik %10) 9+ hedefi,
ve performans/erişilebilirlik tarafında jüriye bahane bırakmayan teknik kalite.

## 2. Hedefler, hedef dışı, anti-hedefler

**Hedefler**
- Sinematik açılış: karanlık → kırmızı gözler → yukarı bükülen alev → metalik kurt yüzü → turkuaz/kırmızı rim ışık → header ve "aşağı kaydır".
- Tek bir görsel dil ve imza motif: **"Bölünmüş ışık"** — sol turkuaz, sağ kırmızı (logodaki gibi). Her etkileşim bu kurala uyar.
- Bölümler arasında kopukluk yok: siteyi tek bir sürekli sahne gibi yaşatan geçişler.
- Ana sayfa + hizmetler + projeler + Biz Kimiz + detay sayfaları aynı sisteme geçer.
- Mobilde de "oha": mobil için ayrı ama aynı kalitede koreografi, 60fps.

**Hedef dışı**
- CMS (Decap) yapısı, içerik markdown'ları ve iletişim formu API'si değişmez; yalnızca görünüm değişir.
- Yeni metin yazımı (mevcut 4 dildeki içerik korunur; yeni bölüm başlıkları/manifesto için kısa metinler eklenir).
- Gerçek 3D kurt modeli (2.5D relight seçildi).

**Anti-hedefler (teknik olarak çalışsa da başarısızlık sayılır)**
- Intro yüzünden içeriğe geç ulaşmak: intro 6 sn'yi geçmez, her an atlanabilir, aynı oturumda tekrar oynamaz.
- Şablon hissi: eşit kart ızgaraları, generic gradient bloblar, "AI yapımı" görünüm.
- Gamer klişesi: neon her yerde, Orbitron tarzı font, aşırı glow. Lüks ve ölçülü kalmalı.
- Ağır sayfa: mobilde takılma, uzun beyaz ekran, layout kayması.
- Erişilebilirliği feda eden efektler.

## 3. Kısıtlar

- Next.js 15 App Router + React 19 korunur. Vercel'de yayınlanır.
- 4 dil (tr, en, de, es) desteklenir.
- Renk: siyah ve beyaz ana bölüm zeminleri; turkuaz ve kırmızı yalnızca vurgu.
- Performans bütçesi (mobil, 4G, orta segment cihaz):
  - LCP < 2.0 sn (LCP elemanı hero'daki statik poster/başlık, WebGL değil)
  - CLS < 0.02, INP < 150 ms
  - İlk yükte JS < 180 KB gzip (Three.js ve intro shader'ı ayrı chunk, paralel yüklenir)
  - Hero asset seti < 900 KB (AVIF/WebP, normal/derinlik maskeleri tek atlas)
  - Lighthouse mobil: Performans ≥ 90, Erişilebilirlik/En iyi uygulamalar/SEO = 100
- `prefers-reduced-motion`: tüm koreografi kapanır, statik ama yine şık kareler gösterilir.
- WebGL2 yoksa veya cihaz zayıfsa (GPU tier tespiti, ilk karelerin süresi): poster görsel + CSS ışık animasyonu.

## 4. Yaklaşımlar (kurt sahnesi)

| Yaklaşım | Artı | Eksi | Karar |
|---|---|---|---|
| **A. 2.5D relight** — yüksek çözünürlüklü metalik kurt portresi + derinlik/normal/maske haritaları, WebGL shader'da canlı ışık | Referansla birebir görünüm, ay-yıldız yele tam kontrol, hafif, mobilde akıcı | Kamera kurdun etrafında dönemez | **Seçildi** |
| B. Gerçek 3D model (Blender/Sketchfab) | Serbest kamera | Tüyden ay-yıldız zor, ağır, kalite riski | Elendi |
| C. Önceden render video | En kolay | Etkileşimsiz, büyük dosya, "canlı" değil | Elendi |

WebGPU: Jüri API'yi puanlamaz; tarayıcı desteği hâlâ tutarsız. v1 tümüyle WebGL2. WebGPU yalnızca ölçülebilir fayda gösterirse (ör. 100k+ parçacık) sonraki sürümde.

## 5. Yaratıcı konsept: "Işıktan doğan kurt"

Hikâye: Kurt karanlıkta gözlerini açar, ışığı o getirir. Site boyunca bu ışık (iki göz = turkuaz ve kırmızı) okuyucuya eşlik eder ve sonunda kurdun gözlerine geri döner.

### İmza motifler
1. **Bölünmüş ışık:** Sol kenar turkuaz, sağ kenar kırmızı. Hover'larda, imleçte, görsel bozulmalarında RGB ayrışması daima turkuaz sola, kırmızı sağa kayar.
2. **Hilal geçişi:** Siyah ↔ beyaz bölüm geçişleri düz çizgi değil, hilal eğrisi şeklinde bir perde olarak kayar (yeledeki aydan gelir). Sayfa geçişleri de aynı hilal perdeyle yapılır.
3. **Kor (ember) parçacıkları:** Gözlerden yükselen alevin korları kaydırmayla birlikte sayfa boyunca yukarı süzülen ince bir iz bırakır; bölümler arası görsel bağlantı.
4. **Metal:** Başlıklarda ve büyük wordmark'ta imleci izleyen anizotropik metal parlaması (fırçalanmış çelik, logodaki gibi).

### Tipografi
- Display: geniş, keskin köşeli, teknik ama lüks bir yazı ailesi (logodaki "G-WOLF" wordmark'ına akraba). Aday kısa listesi tarayıcıda yan yana denenir; Orbitron/gamer fontları yasak.
- Metin: nötr, çok okunur bir grotesk.
- Etiket/sayaç: mono.
- Ölçek: 10vw'ye varan dev başlıklar ile 12–13px mono etiketler arasında güçlü kontrast.
- `next/font` ile self-host, `font-display: swap`, subset (Latin + Latin Ext; Türkçe ve Almanca karakterler dahil).

### Renk sistemi (token)
- `--ink` #050506 (siyah zemin, saf siyah değil), `--paper` #f4f3ef (beyaz zemin, kâğıt beyazı)
- `--steel` metalik gri skalası (5 kademe)
- `--teal` #19d3e0 civarı (logodaki turkuaz, şimdiki mavi değil), `--ember` #ff2a3a civarı (logodaki kırmızı)
- Vurgular toplam yüzeyin %5'ini geçmez.

## 6. Ana sayfa koreografisi

Her bölüm için: zemin · ne olur · bir sonrakine nasıl bağlanır.

### 0. Yükleme + Intro (siyah) — ~5.5 sn, atlanabilir
- 0.0 sn: Tam karanlık. Sağ altta mono sayaç `000 → 100` gerçek asset yükleme ilerlemesini gösterir (ayrı bir loader ekranı yok; intro'nun parçası).
- 0.6 sn: İki kırmızı göz kısılarak yanar (bloom, hafif titreşim).
- 1.2 sn: Gözlerden alev yükselir: noise tabanlı, yukarı kıvrılan duman/ateş shader'ı; korlar saçılır.
- 2.4 sn: Soldan turkuaz rim ışık süpürür → yüz hatları belirir. 2.9 sn: sağdan kırmızı rim ışık.
- 3.4 sn: Metal yüzeyde speküler parlamalar dolaşır; yeledeki tüyler hilal ve yıldız şeklinde ışıkla vurgulanır.
- 4.2 sn: Kurdun altında başlık satır satır maskeli açılır; header yukarıdan iner; "Aşağı kaydır" CTA'sı nefes alan bir çizgiyle belirir.
- Sonrası: Fare hareketi ışıkların açısını hafifçe değiştirir (parallax + relight). Mobilde cihaz eğimi (izin isteyen API kullanılmaz; yalnızca dokunmayla).
- Kaydırma başladığında kurt hafifçe geri çekilir, gözler son kez parlar, korlar bir sonraki bölüme akar.
- "Geç" butonu sağ üstte, ilk saniyeden itibaren. Aynı oturumda ikinci ziyarette intro 1.2 sn'lik kısa versiyona düşer.
- Ses (opsiyonel, varsayılan kapalı): header'da ses düğmesi; açıkken WebAudio ile sentezlenmiş düşük drone + alev "tutuşma" sesi. Harici ses dosyası yok.

### 1. Manifesto (beyaz) — hilal perdeyle açılır
- Dev tipografi: stüdyonun tek cümlelik vaadi. Kelimeler kaydırmaya bağlı olarak soldan sağa bir "ışık süpürmesi" ile koyulaşır (gri → siyah). Bir kelime turkuaz, bir kelime kırmızı.
- Yanında küçük mono etiketler: kuruluş, odak alanları.
- Bağlantı: Son kelime ekranda kalırken hilal perde siyaha döner.

### 2. Hizmetler (siyah)
- Kart ızgarası yok. Dev tipografik liste: "SaaS / Mobil Uygulama / Mobil Oyun / Web". Satır üzerine gelince imleci takip eden bir WebGL görsel düzlemi açılır; hareket hızına göre turkuaz/kırmızı RGB ayrışması ve sıvı bozulma.
- Satırda numara, kısa açıklama ve teklif etiketleri belirir.
- Mobilde: her satır dokunmayla genişleyen bir akordeon, görsel satırın içinde.
- Bağlantı: Korlar listenin kenarından aşağı akar.

### 3. Süreç (beyaz) — sabitlenmiş (pinned)
- 4 adım bir **hilal yay** üzerinde dizilir. Kaydırdıkça yay çizilir (SVG stroke), her adım sırayla odaklanır. 4. adım "Yayın" yayın ucunda bir **yıldız**a dönüşür: hilal + yıldız tamamlanır.
- Bağlantı: Yıldız parlar, ekran siyaha döner.

### 4. Projeler (siyah)
- Her proje tam genişlik, kaydırmayla büyüyen bir sahne (scale 0.8 → 1). Görsel WebGL düzleminde; hover'da yer değiştirme (displacement) haritasıyla açılır. Durum etiketi, yıl, rol mono yazıyla.
- İmleç proje üzerinde "İncele" yazılı bir yuvarlağa dönüşür.
- Bağlantı: Son projeden sonra hilal perde beyaza açılır.

### 5. Stüdyo (beyaz)
- Beyaz zemin üzerinde **beyaz metal** kurt amblemi: aynı relight shader'ı açık tonlarda, kabartma gibi. İmleç ışık kaynağı olur.
- Kısa "biz kimiz" metni ve sayfaya bağlantı.

### 6. İletişim + Footer (siyah)
- Kapanış: karanlıkta kurdun gözleri yeniden açılır (intro'ya geri dönüş). "Projenizi konuşalım" dev başlığı.
- Form yeniden tasarlanır: alt çizgili alanlar, odakta turkuaz, hata durumunda kırmızı, gönderimde göz kırpma animasyonu.
- Footer'ın altında ekran genişliğinde dev "G-WOLF" metal wordmark, imleci izleyen parlama.

## 7. Diğer sayfalar
- **/hizmetler, /projeler:** Ana sayfadaki liste/proje dilini büyük ölçekte kullanır; filtre yok.
- **Detay sayfaları:** Dev başlık + kapak görseli (WebGL düzlem) + içerik; alt kısımda "sonraki proje/hizmet" tam ekran geçişi (sonsuz akış).
- **/biz-kimiz:** Manifesto dili; misyon/vizyon dev tipografi; stüdyo amblemi.
- **Sayfa geçişleri:** Hilal perde (View Transitions API varsa onunla; yoksa kendi katmanımız).

## 8. Etkileşim sistemi
- Smooth scroll: Lenis (dokunmatikte yerel kaydırma).
- İmleç: küçük nokta + hızla turkuaz/kırmızıya ayrışan halka; linkte büyür, görselde "İncele" olur. Dokunmatik cihazda yok.
- Mikro etkileşimler: manyetik butonlar, harf harf hover, link alt çizgisinin soldan turkuaz sağdan kırmızı dolması.
- Header: scroll aşağıda gizlenir, yukarıda geri gelir; zemin rengine göre (siyah/beyaz bölüm) kendi rengini tersine çevirir.
- Menü (mobil + masaüstü "menü"): tam ekran, hilal perdeyle açılır, dev linkler.

## 9. Teknik mimari
- **Animasyon:** anime.js v4 (timeline, stagger, scroll-sync); kaydırma ilerlemesi Lenis'ten tek bir RAF döngüsünde dağıtılır.
- **WebGL:** Three.js, tek bir paylaşılan `WebGLRenderer` ve tek tam ekran canvas (`position: fixed`), DOM öğelerinin konumuna senkron düzlemler. Hero sahnesi, hizmet hover düzlemi, proje düzlemleri, stüdyo amblemi aynı renderer'ı paylaşır. Ekranda olmayan sahne çizilmez; sekme gizliyken döngü durur.
- **Kalite kademeleri:** DPR sınırı (masaüstü 2, mobil 1.5), GPU tier ve ilk 30 karenin süresine göre otomatik kalite düşürme (bloom kapatma, parçacık azaltma, sonra statik moda geçiş).
- **SSR:** Tüm metin ve linkler sunucuda render edilir (SEO + LCP). WebGL ve intro istemci tarafında, dinamik import ile.
- **i18n:** DOM değiştiren `data-i18n` sistemi kaldırılır; metinler React state/context'ten okunur. Bölünmüş (harf/kelime) animasyonlu başlıklar dil değişiminde yeniden kurulur. URL yapısı değişmez.
- **Asset hattı:** Kurt portresi AI ile üretilir (referans görseller + logo stiline uygun prompt), ardından:
  - derinlik haritası (derinlik tahmin modeli veya elle düzeltilmiş),
  - normal haritası (derinlikten üretilir),
  - maskeler atlası: gözler, yele hilali, yıldız, metal/tüy ayrımı (R/G/B/A kanallarında).
  - Çıktılar AVIF/WebP, 2048 masaüstü / 1024 mobil.
- **Stil:** Mevcut `site.css` yerine token tabanlı yeni stil katmanı (CSS Modules veya tek global token dosyası + bileşen stilleri). Tailwind preflight kapalı kalır.

## 10. Kalite kapısı (her bölüm ve bütün için)
Her bölüm bitince ve sonunda tüm site için, Awwwards jürisi gibi puanlanır (1–10):
- Tasarım, Kullanılabilirlik, Yaratıcılık, İçerik
- Ek: Bir önceki/sonraki bölümle bağlantı (süreklilik), mobil karşılığı, performans (fps, kare düşüşü)
- 9 altındaki her puan için somut düzeltme yapılır ve yeniden puanlanır.
- Gerçek tarayıcıda doğrulanır: masaüstü 1440, tablet 768, mobil 375; açık/koyu bölüm geçişleri; reduced-motion; Lighthouse.

## 11. Builder'a bırakılanlar
- Display/metin font seçimi (bölüm 5 ölçütleriyle, tarayıcıda yan yana denenerek).
- Shader parametreleri, easing eğrileri, tam zamanlamalar (koreografi bölüm 6'daki sırayı ve süre sınırlarını korur).
- Bileşen ve dosya yapısı.
- Manifesto cümlesi ve yeni kısa başlıklar (4 dilde, mevcut ton ile).
