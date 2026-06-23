package com.cloudcost.assistant.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "resource_inventory")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResourceInventory {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private Long accountId;

    @Column(name = "resource_id", nullable = false, length = 150)
    private String resourceId;

    @Column(name = "resource_name", length = 150)
    private String resourceName;

    @Column(nullable = false, length = 50)
    private String type; // EC2, EBS, RDS, S3

    @Column(length = 50)
    private String status; // running, stopped, available, unattached

    @Column(name = "launch_time")
    private LocalDateTime launchTime;

    @Column(name = "instance_type", length = 50)
    private String instanceType; // e.g. "t3.large" or "db.r5.xlarge"

    @Column(name = "cpu_utilization")
    private Double cpuUtilization; // average CPU percentage

    @Column(name = "connections_count")
    private Integer connectionsCount; // for RDS active connections

    @Column(name = "storage_size_gb")
    private Double storageSizeGb; // for S3 size or EBS size

    @Column(name = "object_count")
    private Long objectCount; // for S3

    @Column(name = "monthly_cost")
    private Double monthlyCost; // estimated monthly baseline cost

    @Column(name = "scanned_at")
    private LocalDateTime scannedAt;
}
