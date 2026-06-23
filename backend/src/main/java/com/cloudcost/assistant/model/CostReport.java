package com.cloudcost.assistant.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "cost_reports")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CostReport {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private Long accountId;

    @Column(name = "report_name", nullable = false, length = 150)
    private String reportName;

    @Column(name = "generated_at", nullable = false)
    private LocalDateTime generatedAt;

    @Lob
    @Column(name = "pdf_data", columnDefinition = "BLOB")
    private byte[] pdfData;

    @Column(name = "estimated_savings")
    private Double estimatedSavings;

    @Column(name = "total_resources")
    private Integer totalResources;
}
