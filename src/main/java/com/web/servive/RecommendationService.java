package com.web.servive;

import com.web.dto.request.TrackRequest;
import com.web.entity.Product;
import com.web.entity.User;
import com.web.entity.UserActivity;
import com.web.enums.ActionType;
import com.web.enums.CategoryType;
import com.web.enums.StatusInvoice;
import com.web.repository.CartRepository;
import com.web.repository.InvoiceDetailRepository;
import com.web.repository.ProductRepository;
import com.web.repository.UserActivityRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class RecommendationService {

    // ----- trọng số hành vi -----
    private static final double W_PURCHASE = 5;
    private static final double W_CART = 3;
    private static final double W_SEARCH = 2;
    private static final double W_VIEW = 1;
    // ----- cấu hình -----
    private static final int DAYS_BACK = 60;
    private static final int MAX_EVENTS = 200;
    private static final double HALF_LIFE_DAYS = 14.0;   // hành vi càng cũ càng ít giá trị
    private static final int MAX_PER_BRAND = 4;          // tối đa 4 máy cùng hãng trong danh sách

    @Autowired
    private UserActivityRepository activityRepository;
    @Autowired
    private InvoiceDetailRepository invoiceDetailRepository;
    @Autowired
    private CartRepository cartRepository;
    @Autowired
    private ProductRepository productRepository;

    public static class Result {
        public boolean personalized;
        public List<Product> products = new ArrayList<>();
    }

    private static class Scored {
        Product product;
        double score;
        Scored(Product product, double score) {
            this.product = product;
            this.score = score;
        }
    }

    /* ===================== GHI NHẬN HÀNH VI ===================== */
    public void track(User user, TrackRequest req) {
        if (req == null || req.getSessionId() == null || req.getSessionId().isBlank()
                || req.getSessionId().length() > 64) {
            return;
        }
        ActionType type;
        try {
            type = ActionType.valueOf(req.getAction());
        } catch (Exception e) {
            return;
        }
        String keyword = null;
        Long productId = null;
        if (type == ActionType.VIEW) {
            if (req.getProductId() == null) return;
            productId = req.getProductId();
        } else {
            keyword = req.getKeyword() == null ? "" : req.getKeyword().trim();
            if (keyword.isEmpty()) return;
            if (keyword.length() > 100) keyword = keyword.substring(0, 100);
        }
        if (user != null) {
            activityRepository.claimSession(user.getId(), req.getSessionId());
        }
        UserActivity a = new UserActivity();
        a.setUserId(user != null ? user.getId() : null);
        a.setSessionId(req.getSessionId());
        a.setActionType(type);
        a.setProductId(productId);
        a.setKeyword(keyword);
        a.setCreatedAt(LocalDateTime.now());
        activityRepository.save(a);
    }

    /* ===================== GỢI Ý CHO TRANG CHỦ ===================== */
    public Result recommendHome(User user, String sessionId, int size) {
        boolean hasSession = sessionId != null && !sessionId.isBlank() && sessionId.length() <= 64;
        if (user != null && hasSession) {
            activityRepository.claimSession(user.getId(), sessionId);
        }

        // ---------- 1. Gom hành vi ----------
        Map<Long, Double> interaction = new HashMap<>();   // productId -> điểm
        Map<String, Double> keywords = new HashMap<>();    // từ khóa tìm kiếm -> điểm
        Set<Long> purchased = new HashSet<>();

        if (user != null) {
            List<StatusInvoice> excluded = Arrays.asList(StatusInvoice.DA_HUY, StatusInvoice.KHONG_NHAN_HANG);
            for (Long id : invoiceDetailRepository.findPurchasedProductIds(user.getId(), excluded)) {
                purchased.add(id);
                interaction.merge(id, W_PURCHASE, Double::sum);
            }
            for (Long id : cartRepository.findProductIdsByUser(user.getId())) {
                interaction.merge(id, W_CART, Double::sum);
            }
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime since = now.minusDays(DAYS_BACK);
        Pageable limit = PageRequest.of(0, MAX_EVENTS);
        List<UserActivity> events = new ArrayList<>();
        if (user != null) {
            events = activityRepository.findRecentByUser(user.getId(), since, limit);
        } else if (hasSession) {
            events = activityRepository.findRecentBySession(sessionId, since, limit);
        }
        for (UserActivity e : events) {
            double ageDays = Duration.between(e.getCreatedAt(), now).toMinutes() / 1440.0;
            double decay = Math.pow(0.5, ageDays / HALF_LIFE_DAYS);
            if (e.getActionType() == ActionType.VIEW && e.getProductId() != null) {
                interaction.merge(e.getProductId(), W_VIEW * decay, Double::sum);
            } else if (e.getActionType() == ActionType.SEARCH && e.getKeyword() != null) {
                String key = e.getKeyword().toLowerCase().replace("điện thoại", "").trim();
                if (!key.isEmpty()) keywords.merge(key, W_SEARCH * decay, Double::sum);
            }
        }

        // ---------- 2. Danh sách ứng viên: điện thoại còn bán ----------
        List<Product> candidates = productRepository.findAll().stream()
                .filter(p -> !Boolean.TRUE.equals(p.getDeleted()))
                .filter(p -> p.getCategory() != null && p.getCategory().getCategoryType() == CategoryType.DIEN_THOAI)
                .collect(Collectors.toList());
        Map<Long, Product> byId = new HashMap<>();
        for (Product p : candidates) byId.put(p.getId(), p);

        // ---------- 3. Hồ sơ sở thích ----------
        Map<Long, Double> brandW = new HashMap<>();
        Map<String, Double> osW = new HashMap<>();
        double priceSum = 0, priceW = 0;
        for (Map.Entry<Long, Double> en : interaction.entrySet()) {
            Product p = byId.get(en.getKey());
            if (p == null) continue;   // sản phẩm đã xóa hoặc là phụ kiện -> bỏ qua
            double w = en.getValue();
            if (p.getTradeMark() != null) brandW.merge(p.getTradeMark().getId(), w, Double::sum);
            if (p.getOperaSystem() != null && !p.getOperaSystem().isEmpty()) osW.merge(p.getOperaSystem(), w, Double::sum);
            if (p.getPrice() != null) {
                priceSum += p.getPrice() * w;
                priceW += w;
            }
        }
        double avgPrice = priceW > 0 ? priceSum / priceW : 0;
        boolean hasProfile = !brandW.isEmpty() || !keywords.isEmpty();

        Result result = new Result();

        // ---------- 4a. Chưa có hành vi -> bán chạy ----------
        if (!hasProfile) {
            result.personalized = false;
            result.products = candidates.stream()
                    .sorted((a, b) -> Integer.compare(sold(b), sold(a)))
                    .limit(size)
                    .collect(Collectors.toList());
            return result;
        }

        // ---------- 4b. Chấm điểm từng ứng viên ----------
        double maxBrand = maxOf(brandW.values());
        double maxOs = maxOf(osW.values());
        double maxKw = maxOf(keywords.values());
        int maxSold = Math.max(1, candidates.stream().mapToInt(this::sold).max().orElse(1));

        List<Scored> scored = new ArrayList<>();
        for (Product p : candidates) {
            if (purchased.contains(p.getId())) continue;   // đã mua rồi thì không gợi ý lại
            double score = 0;

            // cùng hãng với thứ người dùng quan tâm
            if (p.getTradeMark() != null) {
                score += 0.35 * brandW.getOrDefault(p.getTradeMark().getId(), 0.0) / maxBrand;
            }
            // giá gần với tầm giá hay quan tâm
            if (avgPrice > 0 && p.getPrice() != null) {
                score += 0.25 * Math.max(0, 1 - Math.abs(p.getPrice() - avgPrice) / avgPrice);
            }
            // cùng hệ điều hành
            if (p.getOperaSystem() != null) {
                score += 0.15 * osW.getOrDefault(p.getOperaSystem(), 0.0) / maxOs;
            }
            // khớp từ khóa đã tìm
            if (!keywords.isEmpty()) {
                String hay = ((p.getName() == null ? "" : p.getName()) + " "
                        + (p.getTradeMark() != null && p.getTradeMark().getName() != null ? p.getTradeMark().getName() : ""))
                        .toLowerCase();
                double kw = 0;
                for (Map.Entry<String, Double> k : keywords.entrySet()) {
                    if (hay.contains(k.getKey())) kw += k.getValue();
                }
                score += 0.25 * Math.min(1.0, kw / maxKw);
            }
            // hơi ưu tiên máy bán chạy
            score += 0.05 * sold(p) / (double) maxSold;

            scored.add(new Scored(p, score));
        }
        scored.sort((a, b) -> Double.compare(b.score, a.score));

        // ---------- 5. Chọn top, giới hạn mỗi hãng cho đa dạng ----------
        List<Product> picked = new ArrayList<>();
        Map<Long, Integer> brandCount = new HashMap<>();
        for (Scored s : scored) {
            if (picked.size() >= size) break;
            Long brand = s.product.getTradeMark() != null ? s.product.getTradeMark().getId() : -1L;
            if (brandCount.getOrDefault(brand, 0) >= MAX_PER_BRAND) continue;
            brandCount.merge(brand, 1, Integer::sum);
            picked.add(s.product);
        }
        for (Scored s : scored) {   // chưa đủ số lượng thì bù thêm
            if (picked.size() >= size) break;
            if (!picked.contains(s.product)) picked.add(s.product);
        }

        result.personalized = true;
        result.products = picked;
        return result;
    }

    private int sold(Product p) {
        return p.getQuantitySold() == null ? 0 : p.getQuantitySold();
    }

    private double maxOf(Collection<Double> values) {
        return values.stream().mapToDouble(Double::doubleValue).max().orElse(1.0);
    }
}