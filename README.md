# İş davamiyyəti — PWA demo

Mobil brauzerdə açılan və quraşdırıla bilən statik prototipdir. İdarəçi bu brauzerdə işçi və üz şəkillərini qeyd edir; QR səhifəsi üz uyğunluğunu və GPS yerini yoxlayır.

## GitHub Pages-də yayımlamaq

1. Bu qovluğun məzmununu GitHub repository-nin kök qovluğuna yükləyin.
2. Repository-də **Settings → Pages → Build and deployment → Source** bölməsindən **GitHub Actions** seçin.
3. `main` branch-ə push etdikdə `.github/workflows/pages.yml` saytı avtomatik yayımlayır.
4. Telefonla yaradılan `https://...github.io/...` ünvanını açın. Brauzerin menyusundan **Add to Home Screen / Ana ekrana əlavə et** seçin; uyğun brauzerdə səhifədəki quraşdırma düyməsi də görünəcək.

HTTPS GitHub Pages-dən avtomatik verilir. Repository adının URL-də əlavə qovluq yaratması dəstəklənir.

## Lokal başlatmaq

1. `Start-demo.bat` faylını açın (Node.js tələb olunur).
2. Brauzerdə `http://localhost:8787` açın.
3. **İşçilər → İşçi əlavə et** bölməsindən adınızı, kodunuzu və 1–3 aydın üz şəklinizi əlavə edin.
4. **İş yeri / GPS** bölməsində iş yerinin yerini yadda saxlayın. GPS icazəsi alınmasa, davamiyyət səhifəsində sınaq məkanı rejimindən istifadə edin.
5. **Divar QR kodu** bölməsindən QR kodu yükləyib yoxlayın.

## Məlumat və məhdudiyyətlər

- Bu statik demo məlumatı serverə göndərmir. İşçilər, üz təsvirləri, iş yeri və qeydlər yalnız qeydiyyat edilən brauzerin `localStorage` yaddaşında saxlanır. Başqa telefonda məlumat paylaşılmır.
- Fotoşəkillər üz təsvirinə çevrilir və yalnız həmin brauzerdə saxlanır. Üz tanıma kitabxanası və modelləri CDN-dən yükləndiyinə görə ilk yükləmə və tanıma üçün internet lazımdır.
- Service worker tətbiqin əsas fayllarını offline açmağa çalışır; bu, üz tanıma modelini offline etmir.
- Üz tanıma səhvləri, saxta selfi/ekran yoxlaması, server verilənlər bazası, işçi hesabları və inzibatçı girişi yoxdur. Bu prototipi real davamiyyət, əməkhaqqı və işə qəbul qərarlarında istifadə etməyin.

## Telefonda QR ilə yoxlama

GitHub Pages ünvanı telefonda açılır və QR həmin ümumi HTTPS ünvanını göstərə bilər. Lakin demo məlumatları cihazlar arasında sinxronlaşmır: QR-ı telefonla skan etməzdən əvvəl telefonun öz brauzerində həmin işçini qeydiyyata almaq lazımdır. Şirkətdə bütün işçilər üçün ortaq siyahı və davamiyyət cədvəli üçün server və verilənlər bazası tələb olunur.
