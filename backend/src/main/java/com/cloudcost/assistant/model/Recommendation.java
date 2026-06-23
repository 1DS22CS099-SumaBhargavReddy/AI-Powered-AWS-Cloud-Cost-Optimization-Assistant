package com.cloudcost.assistant.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "recommendations")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Recommendation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private Long accountId;

    @Column(name = "resource_id", nullable = false, length = 150)
    private String resourceId;

    @Column(name = "resource_type", nullable = false, length = 50)
    private String resourceType; // EC2, EBS, RDS, S3

    @Column(nullable = false, length = 150)
    private String action; // Downsize t3.large -> t3.small, Delete volume, etc.

    @Column(name = "estimated_savings", nullable = false)
    private Double estimatedSavings; // Monthly savings in USD

    @Column(nullable = false, length = 20)
    private String priority; // HIGH, MEDIUM, LOW

    @Column(length = 2000)
    private String rationale; // Rationale behind recommendation

    @Column(nullable = false, length = 20)
    private String status; // ACTIVE, APPLIED, IGNORED

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
