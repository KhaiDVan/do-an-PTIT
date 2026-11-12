/* =====================================================
   GHI NHẬN HÀNH VI & GỢI Ý SẢN PHẨM TRANG CHỦ
   ===================================================== */
var BEHAVIOR_SESSION_KEY = "behaviorSessionId";

// sessionId ẩn danh, lưu ở localStorage để giữ nguyên giữa các lần mở web
function getBehaviorSessionId() {
    var id = null;
    try { id = localStorage.getItem(BEHAVIOR_SESSION_KEY); } catch (e) {}
    if (!id) {
        id = (window.crypto && crypto.randomUUID)
            ? crypto.randomUUID()
            : "s-" + Date.now() + "-" + Math.random().toString(36).substring(2, 12);
        try { localStorage.setItem(BEHAVIOR_SESSION_KEY, id); } catch (e) {}
    }
    return id;
}

function behaviorAuthHeaders(withJson) {
    var h = {};
    if (withJson) h['Content-Type'] = 'application/json';
    var t = localStorage.getItem("token");
    if (t) h['Authorization'] = 'Bearer ' + t;
    return h;
}

// action: 'VIEW' (kèm productId) hoặc 'SEARCH' (kèm keyword)
function trackBehavior(action, productId, keyword) {
    try {
        fetch('http://localhost:8080/api/recommend/public/track', {
            method: 'POST',
            headers: behaviorAuthHeaders(true),
            body: JSON.stringify({
                sessionId: getBehaviorSessionId(),
                action: action,
                productId: productId ? Number(productId) : null,
                keyword: keyword || null
            }),
            keepalive: true
        }).catch(function () {});
    } catch (e) {}
}

// trang product?search=... (gồm cả tìm bằng giọng nói)
function trackSearchFromUrl() {
    var kw = new URL(document.URL).searchParams.get("search");
    if (kw && kw.trim() !== "") trackBehavior('SEARCH', null, kw.trim());
}

// hiển thị mục "Gợi ý dành cho bạn" ở trang chủ
async function loadRecommendHome() {
    try {
        var url = 'http://localhost:8080/api/recommend/public/home?size=10&sessionId=' + encodeURIComponent(getBehaviorSessionId());
        const response = await fetch(url, { headers: behaviorAuthHeaders(false) });
        if (!response.ok) return;
        var result = await response.json();
        var list = result.products || [];
        // chưa có hành vi -> không hiện (trang chủ đã có mục Sản phẩm bán chạy)
        if (!result.personalized || list.length === 0) return;

        var main = '';
        for (var i = 0; i < list.length; i++) {
            main += `<div class="col-lg-20p col-md-3 col-sm-6 col-6">
            <div class="singleproduct">
                <a href="detail?id=${list[i].id}"><img src="${list[i].imageBanner}" class="productimg"></a>
                <div class="contentsinglepro">
                    <p class="productname"><a class="productname" href="detail?id=${list[i].id}">${list[i].name}</a></p>
                    <div class="priceproduct">
                        <strong class="newprice">${formatmoney(list[i].price)}</strong>
                        <span class="oldprice">${list[i].oldPrice != null && list[i].oldPrice > 0 ? formatmoney(list[i].oldPrice) : ''}</span>
                    </div>
                </div>
            </div>
        </div>`;
        }
        document.getElementById("sanphamgoiy").innerHTML = main;
        document.getElementById("sectiongoiy").style.display = "block";
    } catch (e) {}
}