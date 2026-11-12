const exceptionCode = 417;
var token = localStorage.getItem("token");
$(document).ready(function() {
    checkroleAdmin();
    loadmenu();

    function loadmenu() {
        // Cấu trúc menu theo giao diện admin shop giày: mục đơn + nhóm thu gọn.
        // Chỉ đổi cách hiển thị, các đường dẫn trang giữ nguyên như cũ.
        var items = [
            { label: "Tổng quan", icon: "fa-home", href: "/admin/index" },
            { label: "Tài khoản", icon: "fa-users", href: "/admin/taikhoan" },
            { label: "Sản phẩm", icon: "fa-boxes", id: "collapseProducts", children: [
                { label: "Tất cả sản phẩm", href: "/admin/product" },
                { label: "Thêm sản phẩm", href: "/admin/addproduct" },
                { label: "Danh mục", href: "/admin/danhmuc" },
                { label: "Thương hiệu", href: "/admin/thuonghieu" }
            ]},
            { label: "Đơn hàng", icon: "fa-shopping-cart", href: "/admin/invoice" },
            { label: "Kho hàng", icon: "fa-warehouse", id: "collapseStock", children: [
                { label: "Nhập hàng", href: "/admin/importproduct" },
                { label: "Nhà cung cấp", href: "/admin/provider" },
                { label: "Bảo hành", href: "/admin/baohanh" }
            ]},
            { label: "Khuyến mại", icon: "fa-gift", id: "collapseSale", children: [
                { label: "Voucher", href: "/admin/voucher" },
                { label: "Banner", href: "/admin/banner" }
            ]},
            { label: "Bài viết", icon: "fa-newspaper", id: "collapseBlog", children: [
                { label: "Tất cả bài viết", href: "/admin/blog" },
                { label: "Thêm bài viết", href: "/admin/addblog" }
            ]},
            { label: "Tin nhắn", icon: "fa-comments", href: "/admin/chat" },
            { label: "Doanh thu", icon: "fa-chart-line", href: "/admin/doanhthu" }
        ];

        // Trang con (add-*) thuộc về mục nào thì làm sáng mục đó
        var alias = {
            "/admin/addvoucher": "/admin/voucher",
            "/admin/addimportproduct": "/admin/importproduct",
            "/admin/add-provider": "/admin/provider"
        };
        var path = window.location.pathname.replace(/\/$/, "").replace(/\.html$/, "");
        path = alias[path] || path;
        var isActive = function(h) { return h && h === path; };

        var html = "";
        items.forEach(function(it) {
            if (!it.children) {
                html += `<a class="nav-link ${isActive(it.href) ? "active" : ""}" href="${it.href}">
                    <div class="sb-nav-link-icon"><i class="fas ${it.icon}"></i></div>${it.label}</a>`;
                return;
            }
            var open = it.children.some(function(c) { return isActive(c.href); });
            html += `<a class="nav-link ${open ? "active" : "collapsed"}" href="#" data-bs-toggle="collapse" data-bs-target="#${it.id}" aria-expanded="${open}" aria-controls="${it.id}">
                    <div class="sb-nav-link-icon"><i class="fas ${it.icon}"></i></div>${it.label}
                    <div class="sb-sidenav-collapse-arrow"><i class="fas fa-angle-down"></i></div></a>
                <div class="collapse ${open ? "show" : ""}" id="${it.id}" data-bs-parent="#sidenavAccordion">
                    <nav class="sb-sidenav-menu-nested nav">
                        ${it.children.map(function(c) {
                            return `<a class="navchild ${isActive(c.href) ? "active" : ""}" href="${c.href}">${c.label}</a>`;
                        }).join("")}
                    </nav></div>`;
        });
        html += `<a onclick="dangXuat()" class="nav-link" href="#">
                    <div class="sb-nav-link-icon"><i class="fas fa-sign-out-alt"></i></div>Đăng xuất</a>`;

        document.getElementById("layoutSidenav_nav").innerHTML =
            `<nav class="sb-sidenav accordion sb-sidenav-light" id="sidenavAccordion">
                <div class="sb-sidenav-menu"><div class="nav">${html}</div></div>
            </nav>`;

        // Tiêu đề trang lấy theo mục đang chọn (nếu trang chưa có tiêu đề riêng)
        var cur = null;
        items.forEach(function(it) {
            if (isActive(it.href)) cur = it.label;
            (it.children || []).forEach(function(c) { if (isActive(c.href)) cur = c.label; });
        });
        var main = document.querySelector("main.main");
        if (main && cur && !main.querySelector("h1, h2, .page-title")) {
            main.insertAdjacentHTML("afterbegin", `<h1 class="page-title">${cur}</h1>`);
        }
    }
    loadtop()
    buildMenuSearch();

    function loadtop() {
        var top =
            `<a class="navbar-brand ps-3" href="/admin/index">Quản trị hệ thống</a>
        <button class="btn btn-link btn-sm order-1 order-lg-0 me-4 me-lg-0" id="sidebarToggle" href="#!"><i class="fas fa-bars"></i></button>
        <div class="d-flex d-md-inline-block form-inline ms-auto me-0 me-md-3 my-2 my-md-0 topnav-search">
            <div class="input-group">
                <input class="form-control" type="text" id="timkienket" placeholder="Tìm kiếm liên kết" aria-label="Tìm kiếm liên kết" />
                <button class="btn btn-primary" type="button"><i class="fas fa-search"></i></button>
            </div>
            <ul id="searchResults" class="list-group position-absolute mt-5 bg-white shadow rounded"></ul>
        </div>
        <ul id="menuleft" class="navbar-nav ms-auto ms-md-0 me-3 me-lg-4">
            <li class="nav-item dropdown">
                <a class="nav-link dropdown-toggle" id="navbarDropdown" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false"><i class="fas fa-user fa-fw"></i></a>
                <ul class="dropdown-menu dropdown-menu-end" aria-labelledby="navbarDropdown">
                    <li><a class="dropdown-item" href="/" target="_blank">Xem trang bán hàng</a></li>
                    <li><hr class="dropdown-divider" /></li>
                    <li><a class="dropdown-item" href="#" onclick="dangXuat()">Đăng xuất</a></li>
                </ul>
            </li>
        </ul>`
        document.getElementById("top").className = "sb-topnav navbar navbar-expand navbar-light bg-light"
        document.getElementById("top").innerHTML = top
    }

    // Ô tìm nhanh trang trong menu (giống admin giày)
    function buildMenuSearch() {
        var input = document.getElementById("timkienket");
        var results = document.getElementById("searchResults");
        if (!input || !results) return;
        var links = [];
        document.querySelectorAll("#layoutSidenav_nav a[href]").forEach(function(a) {
            var href = a.getAttribute("href"), text = a.textContent.trim();
            if (href && href !== "#" && text) links.push({ name: text, url: href });
        });
        input.addEventListener("keyup", function() {
            var kw = this.value.toLowerCase().trim();
            results.innerHTML = "";
            if (!kw) { results.style.display = "none"; return; }
            var found = links.filter(function(l) { return l.name.toLowerCase().indexOf(kw) >= 0; });
            if (!found.length) { results.style.display = "none"; return; }
            found.forEach(function(l) {
                var li = document.createElement("li");
                li.className = "list-group-item list-group-item-action";
                li.style.cursor = "pointer";
                li.textContent = l.name;
                li.onclick = function() { window.location.href = l.url; };
                results.appendChild(li);
            });
            results.style.display = "block";
        });
        document.addEventListener("click", function(e) {
            if (!results.contains(e.target) && e.target !== input) results.style.display = "none";
        });
    }

    var sidebarToggle = document.getElementById("sidebarToggle");
    sidebarToggle.onclick = function() {
        document.body.classList.toggle('sb-sidenav-toggled');
        localStorage.setItem('sb|sidebar-toggle', document.body.classList.contains('sb-sidenav-toggled'));
    }
});

async function dangXuat() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.replace('../dangnhap')
}


function formatmoney(money) {
    const VND = new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
    });
    return VND.format(money);
}

async function checkroleAdmin() {
    var token = localStorage.getItem("token");
    var url = '/api/admin/check-role-admin';
    const response = await fetch(url, {
        method: 'GET',
        headers: new Headers({
            'Authorization': 'Bearer ' + token
        })
    });
    if (response.status > 300) {
        window.location.replace('../dangnhap')
    }
}