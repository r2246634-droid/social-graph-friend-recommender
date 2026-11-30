# Teknik Rapor — Orbit Sosyal Ağ Analiz Stüdyosu

## Amaç ve kapsam

Bu çalışma, yönsüz bir arkadaşlık grafı üzerinde kullanıcı/ilişki yönetimi, ortak çevreye dayalı arkadaş önerileri, en kısa bağlantı zinciri, bağlı topluluk analizi ve merkeziyet ölçümü sunar. Arayüz, kullanıcıların profil ve bağlantılarını değiştirdikçe sonuçları canlı yeniler; ayrıca 100 ve 10.000 kullanıcı senaryolarında üç algoritmanın çalışma süresini ölçer.

## Uygulama mimarisi

Kullanıcı düğümleri `id`, `name`, `role`, `city`, `interests` alanlarını ve hash tabanlı arkadaş kümesini taşır. `SocialGraph`, kullanıcıları özel `CustomHashTable` içinde saklar; karşılıklı komşuluk kayıtları yönsüz kenarı temsil eder. `CustomQueue` BFS için, `CustomMaxHeap` ilk K öneri adayını sınırlı bellekte tutmak için kullanılır. İstemci-sunucu iletişimi gerektirmeyen panel statik dosyaları Node.js yerleşik HTTP sunucusuyla sunar.

## Karmaşıklık ve bellek

| İşlem / yapı | Ortalama zaman | Bellek |
|---|---:|---:|
| Hash tablo `get` / `has` / `delete` | O(1) | O(V) |
| Kullanıcı ekleme (seyrek resize amortize) | O(1) | O(1) ek |
| Komşuluk / arkadaşlık kontrolü | O(1) | O(E) toplam komşuluk kayıtları |
| BFS en kısa yol | O(V + E) | O(V) |
| Topluluk (bağlı bileşen) keşfi | O(V + E) | O(V) |
| Öneri seçimi, C aday ve K sonuç | O(C log K) heap + komşu kesişim hesapları | O(K + C) keşif durumu |
| Etki sıralaması | O(V log V) | O(V) |

Hash tablosu ayrı zincirleme kullanır ve doluluk oranı 0,75 üzerine çıktığında kapasiteyi iki katına çıkarır. Arkadaş kümesinin eleman başına hash maliyetiyle grafın bellek kullanımı O(V + E) olur. Öneri motorunun heap'i her adayı sıralı listeye eklemek yerine yalnızca en iyi K sonucu tutar. Ortak arkadaş/Jaccard hesabı da iki kullanıcının komşuluklarının taranmasını gerektirdiği için gerçek toplam süre, aday sayısının yanı sıra bu derecelere bağlıdır.

## Öneri gerekçesi, Triadic Closure ve Jaccard

Triadic Closure (Üçgensel Kapanma), ortak bir tanıdık üzerinden bağlantısı bulunan iki kişinin yeni bir bağ kurma olasılığının yükseldiği sosyal ağ sezgisidir. Sistem önce 2-hop çevresindeki, halihazırda arkadaş olmayan adayları bulur; isteğe bağlı 3-hop adayları daha düşük puanla değerlendirir.

`J(A, B) = |A ∩ B| / |A ∪ B|`

A ve B, iki kişinin arkadaş kümeleridir. Örneğin dört kişilik birleşimde iki ortak arkadaş varsa Jaccard değeri `2 / 4 = 0,5` olur. Birleşim boş olduğunda katsayı 0 alınır. Sıralama skoru `3 × ortak arkadaş sayısı + 4 × Jaccard + 2 × ortak ilgi alanı sayısı` olarak hesaplanır; üçüncü derece adaylara `0,5` puan mesafe cezası uygulanır. Öneri kartları bu bileşenleri ve ortak tanıdık isimlerini açıkça belirtir.

## Doğrulama

`node --test` ile özel veri yapıları, kullanıcı/arkadaşlık ekleme-silme, Jaccard ve öneri gerekçesi, 2./3. derece adaylar, BFS kısa yol, bağlı bileşenler, merkeziyet ve 10.000 kullanıcılı seyrek graf senaryosu doğrulanır. Benchmark tablosu tarayıcıdaki gerçek `performance.now()` ölçümlerini gösterir; sonuçlar donanıma ve çalışma ortamına bağlıdır.
