package com.web.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TrackRequest {
    private String sessionId;
    private String action;     // VIEW | SEARCH
    private Long productId;
    private String keyword;
}