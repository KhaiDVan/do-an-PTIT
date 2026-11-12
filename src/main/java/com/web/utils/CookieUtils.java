package com.web.utils;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;

import javax.servlet.http.HttpServletResponse;
import java.time.Duration;

public class CookieUtils {
    public static final String JWT_COOKIE = "jwt";

    public static void addJwt(HttpServletResponse res, String token) {
        ResponseCookie c = ResponseCookie.from(JWT_COOKIE, token)
                .httpOnly(true)
                .secure(false)          // đổi thành true khi chạy HTTPS
                .sameSite("Lax")
                .path("/")
                .maxAge(Duration.ofDays(7))   // khớp JWT_EXPIRATION
                .build();
        res.addHeader(HttpHeaders.SET_COOKIE, c.toString());
    }

    public static void clearJwt(HttpServletResponse res) {
        ResponseCookie c = ResponseCookie.from(JWT_COOKIE, "")
                .httpOnly(true).sameSite("Lax").path("/").maxAge(0).build();
        res.addHeader(HttpHeaders.SET_COOKIE, c.toString());
    }
}