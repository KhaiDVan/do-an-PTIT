package com.web.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public enum ProductCondition {
    NEW("Mới"),
    USED("Đã qua sử dụng"),
    DISPLAY("Trưng bày");

    private final String label;
}