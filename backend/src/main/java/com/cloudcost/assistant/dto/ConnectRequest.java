package com.cloudcost.assistant.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ConnectRequest {
    private String accountName;
    private String region;
    private String accessKey;
    private String secretKey;
    private boolean mock;
}
