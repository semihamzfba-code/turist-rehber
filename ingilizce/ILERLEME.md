# İngilizcem – İlerleme

**Durum:** 1. aşama bitti ve yayında (PR #28, 22 Aralık 2026), kullanıcının denemesi bekleniyor. İsteklerin, programın ve kararların tam kaydı: kökteki `CLAUDE.md` → "İngilizcem".
**Yayın:** https://semihamzfba-code.github.io/turist-rehber/ingilizce/

## Komutlar
`npm run dev` · `npm test` (içerik denetimi + mantık testleri) · `npm run build` · `npm run test:e2e` (derlemeden sonra; Playwright gerekir)

## Yapı
- `content/`: tüm ders içeriği (JSON). `program.json` günleri, `lessons/` konuları, `roles/` diyalogları, `pictures.json` sahneleri, `placement.json` seviye testini tutar. Yeni konu eklemek için JSON dosyası + `program.json` satırı yeterlidir.
- `src/lib/`: cevap kontrolü, tekrar, plan, sınav (arayüzden bağımsız, testli). `src/ui/`: ekranlar.

## Kararlar
- "Yoğun program" mesajı eski süre/akış/sınav düzeninin yerine geçti: 1. aşama 10 ders/5 deneme yerine 15 ders/3 deneme (6 gün).
- Denemede "son 2 gün" = son iki program gününün konuları; ilk denemede eski konu olmadığı için o pay da son konulardan gelir. Hata defteri soruları dışında aynı soru, havuz bitmeden tekrar sorulmaz.
- Kısa program sırayı ilerletmez; tekrar + hata defteri + bekleyen kelimelerden oluşur.
- Günde 3 dersten sonra mola önerilir ama "Yine de şimdi devam et" ile geçilebilir.
- Serbest yazılar (günlük, kendi cümlen, resim) otomatik puanlanmaz; biçim uyarısı, örnek cevap ve "Claude'a gönder" vardır.
- Veriler `ing.state.v1` anahtarında, yalnızca tarayıcıda. Ses kayıtları saklanmaz.
- Seviye sonu sınavı A1 tamamlanınca (2. aşama) eklenecek.

## Bilinen sınırlar
- Konuşma tanıma çoğu tarayıcıda internet ister; yoksa yazarak cevap verilir.
- Ses kalitesi telefondaki İngilizce sese bağlıdır. Ses, mikrofon ve konuşma tanıma gerçek telefonda henüz denenmedi.
