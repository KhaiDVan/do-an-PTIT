/* =====================================================
   SO SÁNH SẢN PHẨM - danh sách chờ lưu bằng localStorage
   ===================================================== */
var COMPARE_KEY = "compareList";
var COMPARE_COLLAPSED_KEY = "compareCollapsed";
var COMPARE_MAX = 3;
var compareCondition = { NEW: "Mới", USED: "Đã qua sử dụng", DISPLAY: "Trưng bày" };

function escHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
}

/* ---------- Lưu / đọc danh sách ---------- */
function getCompareList() {
    try {
        var list = JSON.parse(localStorage.getItem(COMPARE_KEY));
        return Array.isArray(list) ? list : [];
    } catch (e) {
        return [];
    }
}

function saveCompareList(list) {
    try { localStorage.setItem(COMPARE_KEY, JSON.stringify(list)); } catch (e) {}
    renderCompareBar();
}

function isCompareCollapsed() {
    try { return localStorage.getItem(COMPARE_COLLAPSED_KEY) === "1"; } catch (e) { return false; }
}

function toggleCompareBar() {
    try { localStorage.setItem(COMPARE_COLLAPSED_KEY, isCompareCollapsed() ? "0" : "1"); } catch (e) {}
    renderCompareBar();
}

/* ---------- Thêm / xóa ---------- */
async function addToCompareById(id, storageLabel) {
    var list = getCompareList();
    if (list.some(function (p) { return String(p.id) === String(id); })) {
        toastr.warning("Sản phẩm đã có trong danh sách so sánh");
        return;
    }
    if (list.length >= COMPARE_MAX) {
        toastr.warning("Chỉ so sánh tối đa " + COMPARE_MAX + " sản phẩm");
        return;
    }
    try {
        const response = await fetch('/api/product/public/findById?id=' + id);
        if (!response.ok) throw new Error("not found");
        var p = await response.json();
        if (p.category && p.category.categoryType != "DIEN_THOAI") {
            toastr.warning("Chỉ hỗ trợ so sánh điện thoại");
            return;
        }
        list = getCompareList();
        list.push({ id: p.id, name: p.name, image: p.imageBanner, storage: storageLabel || "" });
        saveCompareList(list);
        toastr.success("Đã thêm vào danh sách so sánh");
    } catch (e) {
        toastr.error("Không thể thêm sản phẩm, vui lòng thử lại");
    }
}

// Dùng cho nút "So sánh" ở trang chi tiết
function addCurrentToCompare() {
    var id = new URL(document.URL).searchParams.get("id");
    var st = document.querySelector(".storagediv.activecolor");
    var label = st ? st.innerText.trim().replace("-", "/") : "";
    addToCompareById(id, label);
}

function removeFromCompare(id) {
    saveCompareList(getCompareList().filter(function (p) { return String(p.id) !== String(id); }));
}

function clearCompare() {
    saveCompareList([]);
}

function goCompare() {
    var list = getCompareList();
    if (list.length < 2) {
        toastr.warning("Hãy chọn ít nhất 2 sản phẩm để so sánh");
        return;
    }
    window.location.href = "compare?ids=" + list.map(function (p) { return p.id; }).join(",");
}

/* ---------- Thanh so sánh fixed ở đáy trang ---------- */
function renderCompareBar() {
    if (!document.body || document.body.dataset.compareBar === "off") return;
    var list = getCompareList();
    var bar = document.getElementById("comparebar");

    if (list.length === 0) {
        if (bar) bar.remove();
        document.body.style.paddingBottom = "";
        return;
    }
    if (!bar) {
        bar = document.createElement("div");
        bar.id = "comparebar";
        document.body.appendChild(bar);
    }
    var collapsed = isCompareCollapsed();
    bar.className = collapsed ? "comparebar collapsed" : "comparebar";

    var cards = list.map(function (p) {
        return '<div class="comparecard">' +
            '<span class="comparecard-remove" title="Xóa" onclick="removeFromCompare(' + Number(p.id) + ')"><i class="fa fa-times"></i></span>' +
            '<img src="' + escHtml(p.image) + '">' +
            '<div class="comparecard-info"><span>' + escHtml(p.name) + '</span>' +
            (p.storage ? '<span>' + escHtml(p.storage) + '</span>' : '') +
            '</div></div>';
    }).join("");
    for (var i = list.length; i < COMPARE_MAX; i++) {
        cards += '<div class="comparecard comparecard-empty" onclick="window.location.href=\'product\'">' +
            '<span><i class="fa fa-plus"></i> Thêm sản phẩm</span></div>';
    }

    bar.innerHTML =
        '<div class="comparebar-inner">' +
            '<div class="comparelist">' + cards + '</div>' +
            '<button class="comparebtn-go" onclick="goCompare()">So sánh ngay' + (collapsed ? ' (' + list.length + ')' : '') + '</button>' +
            '<button class="comparebtn-toggle" onclick="toggleCompareBar()">' +
                (collapsed ? 'Mở rộng <i class="fa fa-angle-up"></i>' : 'Thu gọn <i class="fa fa-angle-down"></i>') +
            '</button>' +
        '</div>';

    // chừa chỗ để thanh không che nội dung / footer
    document.body.style.paddingBottom = (bar.offsetHeight + 10) + "px";
}

document.addEventListener("DOMContentLoaded", renderCompareBar);
window.addEventListener("storage", renderCompareBar); // đồng bộ giữa các tab

/* =====================================================
   TRANG SO SÁNH (compare.html)
   ===================================================== */
function cVal(v) { return (v === null || v === undefined || v === "") ? null : v; }
function cYesNo(v) { return (v === null || v === undefined) ? null : (v ? "Có" : "Không"); }

var COMPARE_SPECS = [
    { group: "Thông tin chung", rows: [
        ["Hãng", p => p.tradeMark ? cVal(p.tradeMark.name) : null],
        ["Tình trạng", p => compareCondition[p.productCondition] || null],
        ["Ngày ra mắt", p => p.releaseDate ? String(p.releaseDate).substring(0, 10).split("-").reverse().join("/") : null],
        ["Bảo hành", p => p.warrantyMonths != null ? p.warrantyMonths + " tháng" : null],
        ["Phiên bản bộ nhớ", p => (p.productStorages || []).map(s => s.ram + "/" + s.rom).join(", ") || null]
    ]},
    { group: "Màn hình & hiệu năng", rows: [
        ["Màn hình", p => cVal(p.screen)],
        ["Hệ điều hành", p => cVal(p.operaSystem)],
        ["Vi xử lý (CPU)", p => cVal(p.cpu)],
        ["GPU", p => cVal(p.gpu)]
    ]},
    { group: "Camera", rows: [
        ["Camera trước", p => cVal(p.frontCamera)],
        ["Camera sau", p => cVal(p.backCamera)]
    ]},
    { group: "Pin & sạc", rows: [
        ["Dung lượng pin", p => p.batteryCapacity != null ? p.batteryCapacity.toLocaleString("vi-VN") + " mAh" : null],
        ["Công suất sạc", p => p.chargingPower != null ? p.chargingPower + " W" : null],
        ["Sạc không dây", p => cYesNo(p.wirelessCharging)],
        ["Cổng sạc", p => cVal(p.chargingPort)]
    ]},
    { group: "Kết nối", rows: [
        ["Mạng di động", p => cVal(p.mobileNetwork)],
        ["Số khe SIM", p => cVal(p.sim)],
        ["Wi-Fi", p => cVal(p.wifi)],
        ["Bluetooth", p => cVal(p.bluetooth)],
        ["GPS", p => cVal(p.gps)],
        ["NFC", p => cYesNo(p.nfc)],
        ["Jack tai nghe 3.5mm", p => cYesNo(p.headphoneJack)]
    ]},
    { group: "Thiết kế & tính năng", rows: [
        ["Chất liệu", p => cVal(p.material)],
        ["Kích thước", p => cVal(p.dimensions)],
        ["Trọng lượng", p => p.weight != null ? p.weight + " g" : null],
        ["Chống nước/bụi", p => cVal(p.waterResistance)],
        ["Tính năng đặc biệt", p => cVal(p.specialFeature)],
        ["Bảo mật", p => cVal(p.securityInfor)],
        ["Phụ kiện đi kèm", p => cVal(p.accessory)]
    ]}
];

function compareEmptyMessage() {
    return '<div class="compare-empty">Hãy chọn ít nhất 2 sản phẩm để so sánh.<br>' +
        '<a href="product" class="btn btn-primary mt-3">Chọn sản phẩm</a></div>';
}

async function loadComparePage() {
    var box = document.getElementById("comparecontent");
    var param = new URL(document.URL).searchParams.get("ids");
    var ids = (param || getCompareList().map(function (p) { return p.id; }).join(","))
        .split(",").map(function (s) { return s.trim(); })
        .filter(function (s) { return /^\d+$/.test(s); })
        .slice(0, COMPARE_MAX);

    if (ids.length < 2) { box.innerHTML = compareEmptyMessage(); return; }

    var products = await Promise.all(ids.map(async function (id) {
        try {
            const r = await fetch('/api/product/public/findById?id=' + id);
            if (!r.ok) return null;
            return await r.json();
        } catch (e) { return null; }
    }));
    products = products.filter(function (p) { return p != null; });
    if (products.length < 2) { box.innerHTML = compareEmptyMessage(); return; }

    // ----- hàng đầu: ảnh, tên, giá -----
    var head = '<tr><th class="compare-label"><label class="compare-diff">' +
        '<input type="checkbox" id="onlydiff" onchange="toggleOnlyDiff()"> Chỉ xem điểm khác biệt</label></th>';
    products.forEach(function (p) {
        head += '<th class="compare-product">' +
            '<span class="comparecard-remove" title="Bỏ khỏi so sánh" onclick="removeFromComparePage(' + Number(p.id) + ')"><i class="fa fa-times"></i></span>' +
            '<a href="detail?id=' + Number(p.id) + '"><img src="' + escHtml(p.imageBanner) + '"></a>' +
            '<a class="compare-name" href="detail?id=' + Number(p.id) + '">' + escHtml(p.name) + '</a>' +
            '<strong class="compare-price">' + formatmoney(p.price) + '</strong></th>';
    });
    for (var i = products.length; i < COMPARE_MAX; i++) {
        head += '<th class="compare-product compare-add"><a href="product"><i class="fa fa-plus"></i><br>Thêm sản phẩm</a></th>';
    }
    head += '</tr>';

    // ----- các dòng thông số -----
    var body = '';
    COMPARE_SPECS.forEach(function (g) {
        var rowsHtml = '';
        g.rows.forEach(function (r) {
            var values = products.map(function (p) {
                var v = r[1](p);
                return v == null ? null : String(v);
            });
            if (values.every(function (v) { return v === null; })) return; // không sản phẩm nào có dữ liệu -> ẩn dòng
            var same = new Set(values).size === 1;
            rowsHtml += '<tr class="' + (same ? 'compare-same' : '') + '"><td class="compare-label">' + r[0] + '</td>' +
                values.map(function (v) {
                    return '<td>' + (v === null ? '<span class="compare-na">—</span>' : escHtml(v)) + '</td>';
                }).join('') +
                '<td></td>'.repeat(COMPARE_MAX - products.length) + '</tr>';
        });
        if (rowsHtml !== '') {
            body += '<tr class="compare-group"><td colspan="' + (COMPARE_MAX + 1) + '">' + g.group + '</td></tr>' + rowsHtml;
        }
    });

    box.innerHTML = '<table id="comparetable" class="compare-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table>';
}

function toggleOnlyDiff() {
    document.getElementById("comparetable").classList.toggle("onlydiff", document.getElementById("onlydiff").checked);
}

function removeFromComparePage(id) {
    removeFromCompare(id);
    var param = new URL(document.URL).searchParams.get("ids");
    var rest = (param ? param.split(",") : getCompareList().map(function (p) { return String(p.id); }))
        .filter(function (x) { return x !== String(id); });
    window.location.href = "compare?ids=" + rest.join(",");
}