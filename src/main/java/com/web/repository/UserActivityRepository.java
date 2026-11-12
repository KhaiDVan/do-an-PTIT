package com.web.repository;

import com.web.entity.UserActivity;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

public interface UserActivityRepository extends JpaRepository<UserActivity, Long> {

    @Query("select a from UserActivity a where a.userId = ?1 and a.createdAt >= ?2 order by a.createdAt desc")
    List<UserActivity> findRecentByUser(Long userId, LocalDateTime since, Pageable pageable);

    @Query("select a from UserActivity a where a.sessionId = ?1 and a.userId is null and a.createdAt >= ?2 order by a.createdAt desc")
    List<UserActivity> findRecentBySession(String sessionId, LocalDateTime since, Pageable pageable);

    // gắn hành vi của khách (theo sessionId) vào tài khoản khi họ đăng nhập
    @Modifying
    @Transactional
    @Query("update UserActivity a set a.userId = ?1 where a.sessionId = ?2 and a.userId is null")
    int claimSession(Long userId, String sessionId);
}