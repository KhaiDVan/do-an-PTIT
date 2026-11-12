package com.web.api;

import com.web.dto.request.TrackRequest;
import com.web.mapper.ProductMapper;
import com.web.servive.RecommendationService;
import com.web.utils.UserUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/recommend")
@CrossOrigin
public class RecommendApi {

    @Autowired
    private RecommendationService recommendationService;
    @Autowired
    private UserUtils userUtils;
    @Autowired
    private ProductMapper productMapper;

    // ghi nhận hành vi (khách hoặc người đã đăng nhập)
    @PostMapping("/public/track")
    public ResponseEntity<?> track(@RequestBody TrackRequest request) {
        recommendationService.track(userUtils.getUserWithAuthority(), request);
        return new ResponseEntity<>(HttpStatus.OK);
    }

    // danh sách gợi ý cho trang chủ
    @GetMapping("/public/home")
    public ResponseEntity<?> home(@RequestParam(value = "sessionId", required = false) String sessionId,
                                  @RequestParam(value = "size", defaultValue = "10") int size) {
        size = Math.max(1, Math.min(size, 20));
        RecommendationService.Result r =
                recommendationService.recommendHome(userUtils.getUserWithAuthority(), sessionId, size);
        Map<String, Object> body = new HashMap<>();
        body.put("personalized", r.personalized);
        body.put("products", productMapper.listProductToProResponse(r.products));
        return new ResponseEntity<>(body, HttpStatus.OK);
    }
}