# wouldulike_deeplink

우주라이크 딥링크 브릿지 (GitHub Pages): https://cgc-knu.github.io/wouldulike_deeplink/

## 운영용 링크

- 식당: https://cgc-knu.github.io/wouldulike_deeplink/?type=restaurant&id={식당ID}
- 쿠폰함(한정쿠폰 배너): https://cgc-knu.github.io/wouldulike_deeplink/?type=coupons
- 홈: https://cgc-knu.github.io/wouldulike_deeplink/?type=main
- 마일리지 이벤트(임시, 지갑/쿠폰함으로 연결): https://cgc-knu.github.io/wouldulike_deeplink/?type=mileage
- 앱 내 설문: https://cgc-knu.github.io/wouldulike_deeplink/?type=survey&id={설문 코드} (2.6.0 까지의 옛 앱은 설문을 몰라 첫 화면만 열린다)
- 쿠폰 코드 받기: https://cgc-knu.github.io/wouldulike_deeplink/?type=code&id={쿠폰 코드}&src={출처} (Aether › 쿠폰 코드 발급 목록의 「링크·QR」이 만든다)

## 쿠폰 코드 링크·QR (바로 발급)

쿠폰 받는 길은 세 가지다(1216): 앱에서 코드 직접 입력 · QR 바로 발급 · 링크 바로 발급. 아래는 뒤의 둘.

- 앱이 있으면 `wouldulike://code/{코드}?src={출처}` 로 연다. 앱이 로그인 뒤 그 코드로 **바로** 받는다(골라 받는 코드는 매장 고르기로). 2.7.0 까지의 옛 앱은 이 링크를 몰라 첫 화면만 열린다.
- 앱이 없으면 스토어로 바로 보내지 않고 이 페이지(`&noapp=1`)에서 코드를 크게 보여 준다. 「앱 설치하러 가기」를 누르면 코드를 복사한 뒤 스토어로 간다.
- 코드는 늘 화면에 보인다(인앱 브라우저에서 앱이 안 열릴 때 직접 넣을 수 있게). 서버는 바뀌지 않는다 — 앱 「코드 입력」과 같은 쿠폰 받기 API 를 쓴다.
- `src` 는 Aether 가 `code_link`(링크) · `code_qr`(QR) 로 붙이고, GA4 `deep_link_open.link_source` 로 남는다. 매장 QR 값(`qr`·`sticker`·`poster`·`tent`)은 쓰지 않는다.

## 매장 QR (스티커·포스터·텐트)

- 주소: `?type=restaurant&id={식당ID}&src=sticker|poster|tent`
- 앱이 있으면 앱의 해당 매장으로 연다 (앱의 QR 첫 방문 쿠폰·마일리지 흐름 그대로).
- 앱이 없으면: **2026-11-16 00:00 KST 전**에는 스토어, **이후**에는 웹 스탬프(`https://wouldulike-experience.vercel.app/s/{id}?src=…`)로 보낸다. 웹에서 적립하고 앱 설치로 이어진다.
- 이미 붙인 스티커도 같은 주소라 전환일에 자동으로 웹 스탬프로 바뀐다. 전환일·웹 주소는 `bridge.js` 맨 위 `WEB_STAMP_START`, `WEB_STAMP_BASE`.
