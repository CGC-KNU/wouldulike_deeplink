// 우주라이크 딥링크 브릿지 로직. index.html 이 불러 쓰고, node 로도 테스트한다 (bridge.test.js).
//
// 매장 QR: ?type=restaurant&id={restaurant_id}&src=qr|sticker|poster|tent
//   · 앱이 있으면 wouldulike://restaurant/{id}?src={src} 로 연다 (src 는 출처 기록용).
//   · 앱이 없으면 스토어로 보낸다. 앱이 열렸는데도 스토어로 튕기지 않게 한다.

var ANDROID_PACKAGE = "com.coggiri.new1";
var PLAY_URL = "https://play.google.com/store/apps/details?id=" + ANDROID_PACKAGE;
var APP_STORE_URL = "https://apps.apple.com/app/id6740640251";

// 웹 스탬프(wouldulike_experience). 이 시각부터는 "앱이 없는 손님"을 스토어 대신 웹 스탬프로 보낸다.
// 앱이 있으면 그대로 앱으로 가므로 앱의 QR 첫 방문 쿠폰·마일리지 흐름은 그대로다.
var WEB_STAMP_BASE = "https://wouldulike-experience.vercel.app";
var WEB_STAMP_START = new Date("2026-11-16T00:00:00+09:00");

// 이 페이지 자신의 주소. 쿠폰 코드 링크에서 앱이 없을 때 코드를 보여 줄 화면(noapp=1)으로 되돌아온다.
var BRIDGE_URL = "https://cgc-knu.github.io/wouldulike_deeplink/";

// 화면(type) → wouldulike:// 뒤의 경로. 모르는 type 은 앱 첫 화면.
function resolvePath(type, id) {
  type = (type || "").toLowerCase();
  if (type === "restaurant" || type === "restaurants") return id ? "restaurant/" + id : "restaurant";
  if (type === "affiliate") return "restaurant";
  if (type === "tab" && id) return "tab/" + id;
  if (type === "coupons" || type === "coupon") return "coupons";
  if (type === "main") return "main";
  // 앱이 wouldulike://mileage 를 받게 되면 그때 스킴만 바꾸면 됨
  if (type === "mileage") return "coupons";
  if (type === "shop" || type === "mileage-shop" || type === "mileageshop") return "shop";
  if (type === "profile" || type === "profilesetup") return "profile";
  // 앱 내 설문: ?type=survey&id={설문 코드} → wouldulike://survey/{코드}. 코드가 없으면 지금 열린 설문.
  if (type === "survey" || type === "surveys") return id ? "survey/" + id : "survey";
  // 쿠폰 코드 받기: ?type=code&id={쿠폰 코드} → wouldulike://code/{코드}. 앱이 코드를 채운 입력 창을 연다.
  // 코드가 없으면 받을 것이 없으므로 앱 첫 화면.
  if (type === "code") return id ? "code/" + id.toUpperCase() : "";
  return "";
}

// id(식당 번호·탭 번호)는 영문·숫자·밑줄·하이픈만. 주소 경로에 그대로 들어가므로 "/"·"?" 같은 건 버린다.
function sanitizeId(raw) {
  var s = (raw || "").trim();
  return /^[A-Za-z0-9_-]{1,40}$/.test(s) ? s : "";
}

// 출처 표기. 영문 소문자·숫자·밑줄·하이픈 20자까지만 통과시킨다(주소에 그대로 붙으므로).
function sanitizeSrc(raw) {
  var s = (raw || "").toLowerCase();
  return /^[a-z0-9_-]{1,20}$/.test(s) ? s : "";
}

// 매장 링크와 쿠폰 코드 링크에만 src 를 붙인다(스토리·QR 등 어디서 왔는지 앱이 GA4 에 남긴다).
function buildQuery(path, src) {
  if (!src) return "";
  return path.indexOf("restaurant") === 0 || path.indexOf("code/") === 0 ? "?src=" + src : "";
}

function detectPlatform(ua) {
  ua = ua || "";
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "other";
}

// 플랫폼별 이동 계획.
//  · android: intent:// 하나로 "앱 열기, 없으면 fallbackUrl(스토어, 전환일 이후 매장 QR 은 웹 스탬프)" 를 처리한다.
//  · ios: 커스텀 스킴으로 열고, 화면이 그대로면 잠시 뒤 fallbackUrl.
//  · other(PC 등): 이동하지 않고 안내만.
function buildPlan(search, ua, now) {
  var params = new URLSearchParams(search || "");
  var path = resolvePath(params.get("type"), sanitizeId(params.get("id")));
  var src = sanitizeSrc(params.get("src"));
  var query = buildQuery(path, src);
  var deeplink = "wouldulike://" + path + query;
  var platform = detectPlatform(ua);
  var storeUrl = platform === "ios" ? APP_STORE_URL : PLAY_URL;
  var plan = { platform: platform, deeplink: deeplink, storeUrl: storeUrl, fallbackUrl: storeUrl };
  // 매장(id 있음) QR 이고 전환일 이후면, 앱이 없을 때 갈 곳을 웹 스탬프로 바꾼다.
  var restaurantId = path.indexOf("restaurant/") === 0 ? path.slice("restaurant/".length) : "";
  if (restaurantId && ((now || new Date()).getTime() >= WEB_STAMP_START.getTime())) {
    plan.webUrl = WEB_STAMP_BASE + "/s/" + restaurantId + (src ? "?src=" + src : "");
    plan.fallbackUrl = plan.webUrl;
  }
  // 쿠폰 코드 링크: 앱이 없으면 스토어로 바로 보내지 않고 이 페이지에 코드를 보여 준다(noapp=1).
  // 설치한 뒤 「코드 입력」에 직접 넣어야 이어지므로, 코드를 못 보고 스토어로 가면 끊긴다.
  if (path.indexOf("code/") === 0) {
    plan.couponCode = path.slice("code/".length);
    plan.noApp = params.get("noapp") === "1";
    plan.fallbackUrl = BRIDGE_URL + "?type=code&id=" + plan.couponCode + (src ? "&src=" + src : "") + "&noapp=1";
  }
  if (platform === "android") {
    plan.androidIntent =
      "intent://" + path + query +
      "#Intent;scheme=wouldulike;package=" + ANDROID_PACKAGE +
      ";S.browser_fallback_url=" + encodeURIComponent(plan.fallbackUrl) + ";end";
  }
  return plan;
}

if (typeof module !== "undefined") {
  module.exports = { resolvePath: resolvePath, sanitizeSrc: sanitizeSrc, sanitizeId: sanitizeId, buildPlan: buildPlan, detectPlatform: detectPlatform };
}
