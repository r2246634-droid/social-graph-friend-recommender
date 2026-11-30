# Orbit — Sosyal Ağ ve Arkadaşlık Öneri Motoru

Harici kütüphane veya framework kullanmadan hazırlanmış; saf HTML5, CSS3, ES modülleri ve Node.js yerleşik modülleriyle çalışan etkileşimli sosyal ağ analiz paneli.

## Çalıştırma

- Node.js 20 veya üzeri gerekir.
- Proje klasöründe `node server.js` komutunu çalıştırın.
- Tarayıcıda [http://127.0.0.1:4179](http://127.0.0.1:4179) adresini açın.
- Testler: `node --test` (veya `npm test`).

## Kullanım

Üst kısımdan hazır ağ senaryosunu ve aktif profili seçin. Profil kartı, arkadaş listesi, ağ haritası, öneriler ve istatistikler seçimle güncellenir. Arkadaşları aratıp seçebilir; kullanıcı/arkadaşlık ekleyip çıkarabilir ve BFS ile iki profil arasındaki en kısa zinciri bulabilirsiniz. Performans laboratuvarı öneri, yol ve topluluk algoritmalarını 100 ve 10.000 kişilik ağlarda `performance.now()` ile ölçer.

Senaryolar: Üniversite & Teknoloji Topluluğu, Çoklu Şehir Profesyonel Ağı, 100 Kullanıcı ve 10.000 Kullanıcı. Büyük ağ görünümünde harita okunabilir kalması için en çok 520 profil çizilir; grafın tüm kullanıcıları ve bağlantıları algoritmalarda kullanılmaya devam eder.

## Mimari

- `src/structures/`: Ayrı zincirlemeli özel hash tablosu, hash tabanlı küme, FIFO kuyruk, ikili max-heap ve yönsüz sosyal çizge.
- `src/algorithms/socialAnalysis.js`: Arkadaş önerileri, Jaccard, BFS bağlantı yolu, bağlı bileşenler ve derece merkeziyeti.
- `src/data/scenarios.js`: Tekrarlanabilir, seyrek ve kümelenmiş test/demo ağları.
- `app.js`, `index.html`, `styles.css`: Tek ekranlı, etkileşimli dashboard.
- `server.js`: Yalnızca Node.js `http`, `fs`, `path` modüllerini kullanan yerel sunucu.

## Veri yapıları ve karmaşıklık

Kullanıcılar ve komşuluklar özel hash tablosu/küme ile tutulur. Hash tablosu çakışmaları ayrı zincirlemeyle çözer, yük oranı %75'i aşınca iki katına büyür. Beklenen durumda `addUser`, `getUser`, `areFriends`, `addFriendship` ve tek kenar silme O(1); yeniden boyutlandırma seyrek gerçekleştiğinden ekleme amortize O(1)'dir. Bir kullanıcının komşuluk kümesi O(d), tüm çizge O(V + E) bellek kullanır (yönsüz kenarlar için iki komşuluk kaydı).

BFS kuyrukla O(V + E) zamanda çalışır. K topluluk için bağlı bileşen taraması O(V + E), dereceye göre sıralama O(V log V)'dir. Öneri motoru 2-hop (isteğe bağlı 3-hop) komşuluğu tarar; her adayın benzerlik özelliklerini hesapladıktan sonra özel heap ile ilk K sonucu korur. Sıralama maliyeti O(C log K), C erişilen aday sayısıdır; öneri skorunda kullanılan komşu kümelerinin karşılaştırma maliyeti de aday dereceleriyle orantılıdır.

## Öneri modeli

Öneriler, seçilen kullanıcının mevcut arkadaşları olmayan ve 2. derece (isteğe bağlı 3. derece) çevresinde bulunan profillerden çıkarılır. Triadic Closure (Üçgensel Kapanma), ortak tanıdıklar üzerinden yeni bağların oluşma olasılığının yüksek olduğu varsayımını ifade eder. Bu nedenle ortak arkadaş sayısı güçlü bir sinyaldir.

Jaccard benzerliği:

`J(A, B) = |A ∩ B| / |A ∪ B|`

Burada A ve B iki profilin doğrudan arkadaş kümeleridir; birleşim boşsa sonuç 0 kabul edilir. Örnek skor: `3 × ortak arkadaş + 4 × Jaccard + 2 × ortak ilgi alanı`; isteğe bağlı 3. derece önerilere `0,5` puan mesafe indirimi uygulanır. Arayüzde skorun açıklaması; ortak arkadaş adları, Jaccard yüzdesi ve ortak ilgi alanı sayısıyla gösterilir. Bu örnek bir keşif skoru olup kişisel veri ya da gerçek bir makine öğrenmesi modeli kullanmaz.
