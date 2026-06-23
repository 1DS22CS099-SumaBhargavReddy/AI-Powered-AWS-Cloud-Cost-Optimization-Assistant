package com.cloudcost.assistant.service;

import com.cloudcost.assistant.model.ResourceInventory;
import com.cloudcost.assistant.model.Recommendation;
import com.cloudcost.assistant.repository.RecommendationRepository;
import com.cloudcost.assistant.repository.ResourceInventoryRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class RulesEngineService {

    private static final Logger log = LoggerFactory.getLogger(RulesEngineService.class);

    private final ResourceInventoryRepository inventoryRepository;
    private final RecommendationRepository recommendationRepository;

    public RulesEngineService(ResourceInventoryRepository inventoryRepository, RecommendationRepository recommendationRepository) {
        this.inventoryRepository = inventoryRepository;
        this.recommendationRepository = recommendationRepository;
    }

    @Transactional
    public List<Recommendation> evaluateRules(Long accountId) {
        log.info("Evaluating cost optimization rules for account: {}", accountId);
        
        // Delete previous ACTIVE recommendations to prevent duplicates
        recommendationRepository.deleteByAccountIdAndStatus(accountId, "ACTIVE");

        List<ResourceInventory> inventory = inventoryRepository.findByAccountId(accountId);
        List<Recommendation> recommendations = new ArrayList<>();

        for (ResourceInventory res : inventory) {
            // Rule 1: Idle Running EC2 Instances (CPU < 10%)
            if (res.getType().equalsIgnoreCase("EC2") && res.getStatus().equalsIgnoreCase("running")) {
                if (res.getCpuUtilization() != null && res.getCpuUtilization() < 10.0) {
                    double currentCost = res.getMonthlyCost();
                    double targetCost = currentCost * 0.25; // Estimate 75% savings by downsizing (large -> micro/small)
                    double savings = currentCost - targetCost;

                    String action = "Downsize instance " + res.getResourceId() + " (" + res.getInstanceType() + ")";
                    String targetType = getDownsizeTarget(res.getInstanceType());
                    if (targetType != null) {
                        action = "Downsize " + res.getInstanceType() + " -> " + targetType;
                    }

                    recommendations.add(Recommendation.builder()
                            .accountId(accountId)
                            .resourceId(res.getResourceId())
                            .resourceType("EC2")
                            .action(action)
                            .estimatedSavings(savings)
                            .priority(res.getCpuUtilization() < 3.0 ? "HIGH" : "MEDIUM")
                            .rationale("EC2 instance '" + res.getResourceName() + "' (" + res.getInstanceType() + ") has very low average CPU utilization (" + String.format("%.2f", res.getCpuUtilization()) + "%). Downsizing to a smaller instance type will maintain baseline performance while cutting costs.")
                            .status("ACTIVE")
                            .createdAt(LocalDateTime.now())
                            .build());
                }
            }

            // Rule 2: Stopped EC2 Instance
            if (res.getType().equalsIgnoreCase("EC2") && res.getStatus().equalsIgnoreCase("stopped")) {
                double currentCost = res.getMonthlyCost(); // small EBS storage cost
                recommendations.add(Recommendation.builder()
                        .accountId(accountId)
                        .resourceId(res.getResourceId())
                        .resourceType("EC2")
                        .action("Terminate Stopped Instance: " + res.getResourceId())
                        .estimatedSavings(currentCost)
                        .priority("LOW")
                        .rationale("Instance '" + res.getResourceName() + "' has been in 'stopped' status. Terminating unused stopped instances avoids paying storage fees for attached volumes.")
                        .status("ACTIVE")
                        .createdAt(LocalDateTime.now())
                        .build());
            }

            // Rule 3: Unused EBS Volume
            if (res.getType().equalsIgnoreCase("EBS") && res.getStatus().equalsIgnoreCase("available")) {
                double currentCost = res.getMonthlyCost();
                recommendations.add(Recommendation.builder()
                        .accountId(accountId)
                        .resourceId(res.getResourceId())
                        .resourceType("EBS")
                        .action("Delete Unattached Volume: " + res.getResourceId())
                        .estimatedSavings(currentCost)
                        .priority("HIGH")
                        .rationale("EBS volume '" + res.getResourceName() + "' (" + String.format("%.0f", res.getStorageSizeGb()) + " GB) is unattached (status: available). Leaving orphan volumes generates direct waste. Snapshot the volume if needed, then delete it.")
                        .status("ACTIVE")
                        .createdAt(LocalDateTime.now())
                        .build());
            }

            // Rule 4: Unattached Elastic IP
            if (res.getType().equalsIgnoreCase("EIP") && res.getStatus().equalsIgnoreCase("unassociated")) {
                double currentCost = res.getMonthlyCost();
                recommendations.add(Recommendation.builder()
                        .accountId(accountId)
                        .resourceId(res.getResourceId())
                        .resourceType("EIP")
                        .action("Release Unassociated EIP: " + res.getResourceId())
                        .estimatedSavings(currentCost)
                        .priority("MEDIUM")
                        .rationale("Elastic IP is allocated but not associated with any running instance. AWS charges hourly rates for unused Elastic IPs to encourage conservation of IPv4 addresses.")
                        .status("ACTIVE")
                        .createdAt(LocalDateTime.now())
                        .build());
            }

            // Rule 5: Idle RDS Instance (CPU < 5%, Connections = 0)
            if (res.getType().equalsIgnoreCase("RDS") && res.getStatus().equalsIgnoreCase("available")) {
                if (res.getCpuUtilization() != null && res.getCpuUtilization() < 5.0 && 
                        (res.getConnectionsCount() == null || res.getConnectionsCount() == 0)) {
                    double currentCost = res.getMonthlyCost();
                    double targetCost = currentCost * 0.30; // Downsize saving 70%
                    double savings = currentCost - targetCost;

                    recommendations.add(Recommendation.builder()
                            .accountId(accountId)
                            .resourceId(res.getResourceId())
                            .resourceType("RDS")
                            .action("Downsize DB instance " + res.getResourceId())
                            .estimatedSavings(savings)
                            .priority("HIGH")
                            .rationale("RDS database '" + res.getResourceId() + "' (" + res.getInstanceType() + ") is idle. It has " + res.getConnectionsCount() + " active database connections and average CPU usage of " + String.format("%.2f", res.getCpuUtilization()) + "%. Downsize it or stop it temporarily.")
                            .status("ACTIVE")
                            .createdAt(LocalDateTime.now())
                            .build());
                }
            }

            // Rule 6: S3 Lifecycle Transition (Large size > 1TB)
            if (res.getType().equalsIgnoreCase("S3")) {
                if (res.getStorageSizeGb() != null && res.getStorageSizeGb() > 1000.0) {
                    double currentCost = res.getMonthlyCost();
                    // S3 Standard is $0.023/GB. Glacier is $0.004/GB. Moving to Glacier saves ~80%.
                    double savings = currentCost * 0.80;

                    recommendations.add(Recommendation.builder()
                            .accountId(accountId)
                            .resourceId(res.getResourceId())
                            .resourceType("S3")
                            .action("Create Lifecycle Rules to Transition " + res.getResourceId() + " to Glacier")
                            .estimatedSavings(savings)
                            .priority("MEDIUM")
                            .rationale("S3 bucket '" + res.getResourceId() + "' is storing " + String.format("%.1f", res.getStorageSizeGb() / 1024.0) + " TB of files. Implementing a lifecycle policy to transition older files (> 90 days) to Amazon Glacier can reduce storage costs by up to 80%.")
                            .status("ACTIVE")
                            .createdAt(LocalDateTime.now())
                            .build());
                }
            }
        }

        List<Recommendation> savedRecommendations = recommendationRepository.saveAll(recommendations);
        log.info("Evaluated rules for account {}. Generated {} cost saving recommendations.", accountId, savedRecommendations.size());
        return savedRecommendations;
    }

    private String getDownsizeTarget(String instanceType) {
        if (instanceType == null) return null;
        if (instanceType.contains("t3.large")) return "t3.small";
        if (instanceType.contains("t3.medium")) return "t3.micro";
        if (instanceType.contains("m5.xlarge")) return "t3.medium";
        if (instanceType.contains("m5.large")) return "t3.small";
        if (instanceType.contains("c5.xlarge")) return "t3.medium";
        if (instanceType.contains("db.r5.xlarge")) return "db.t3.medium";
        if (instanceType.contains("db.r5.2xlarge")) return "db.t3.large";
        return "t3.micro";
    }
}
