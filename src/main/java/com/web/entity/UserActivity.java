package com.web.entity;

import com.web.enums.ActionType;
import lombok.Getter;
import lombok.Setter;

import javax.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "user_activity")
@Getter
@Setter
public class UserActivity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    private Long userId;            // null nếu chưa đăng nhập
    @Column(length = 64)
    private String sessionId;
    @Enumerated(EnumType.STRING)
    private ActionType actionType;
    private Long productId;         // dùng cho VIEW
    private String keyword;          // dùng cho SEARCH
    private LocalDateTime createdAt;
}