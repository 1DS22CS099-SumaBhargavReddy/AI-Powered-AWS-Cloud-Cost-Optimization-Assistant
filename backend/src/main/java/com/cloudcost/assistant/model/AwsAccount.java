package com.cloudcost.assistant.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "aws_accounts")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AwsAccount {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "account_name", nullable = false, length = 100)
    private String accountName;

    @Column(nullable = false, length = 50)
    private String region;

    @Column(name = "access_key", nullable = false, length = 500)
    private String accessKey;

    @Column(name = "secret_key", nullable = false, length = 500)
    private String secretKey;

    @Column(name = "is_mock", nullable = false)
    private boolean mock;
}
