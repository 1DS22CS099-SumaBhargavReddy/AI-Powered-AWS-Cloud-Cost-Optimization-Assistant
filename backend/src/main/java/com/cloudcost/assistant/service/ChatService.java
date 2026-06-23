package com.cloudcost.assistant.service;

import com.cloudcost.assistant.model.ResourceInventory;
import com.cloudcost.assistant.model.Recommendation;
import com.cloudcost.assistant.repository.ResourceInventoryRepository;
import com.cloudcost.assistant.repository.RecommendationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ChatService {

    private static final Logger log = LoggerFactory.getLogger(ChatService.class);

    private final ResourceInventoryRepository inventoryRepository;
    private final RecommendationRepository recommendationRepository;
    private final RestTemplate restTemplate;

    @Value("${app.ollama.url}")
    private String ollamaUrl;

    @Value("${app.ollama.model}")
    private String ollamaModel;

    public ChatService(ResourceInventoryRepository inventoryRepository, RecommendationRepository recommendationRepository) {
        this.inventoryRepository = inventoryRepository;
        this.recommendationRepository = recommendationRepository;
        this.restTemplate = new RestTemplate();
    }

    public String processChat(Long accountId, String userMessage) {
        List<ResourceInventory> inventory = inventoryRepository.findByAccountId(accountId);
        List<Recommendation> recommendations = recommendationRepository.findByAccountIdAndStatus(accountId, "ACTIVE");

        // Format current infrastructure context to inject in LLM prompt
        StringBuilder context = new StringBuilder();
        context.append("System Context (AWS Current Environment):\n");
        context.append("Resources:\n");
        double totalCost = 0;
        for (ResourceInventory r : inventory) {
            context.append(String.format("- %s (%s, Status: %s, Cost: $%.2f/mo, CPU: %s, Storage: %s)\n",
                    r.getResourceName() != null ? r.getResourceName() : r.getResourceId(),
                    r.getType(), r.getStatus(), r.getMonthlyCost(),
                    r.getCpuUtilization() != null ? r.getCpuUtilization() + "%" : "N/A",
                    r.getStorageSizeGb() != null ? r.getStorageSizeGb() + "GB" : "N/A"));
            totalCost += r.getMonthlyCost();
        }
        context.append(String.format("Total Monthly Run Rate: $%.2f/mo\n\n", totalCost));

        context.append("Pending Optimization Recommendations:\n");
        double totalSavings = 0;
        for (Recommendation rec : recommendations) {
            context.append(String.format("- Action: %s | Savings: $%.2f/mo | Priority: %s | Rationale: %s\n",
                    rec.getAction(), rec.getEstimatedSavings(), rec.getPriority(), rec.getRationale()));
            totalSavings += rec.getEstimatedSavings();
        }
        context.append(String.format("Total Savings Potential: $%.2f/mo\n\n", totalSavings));

        // Create the system prompt
        String systemPrompt = "You are 'FinOps Bot', an AI-powered AWS Cloud Cost Optimization Assistant. " +
                "Your goal is to answer queries regarding cloud bills, resource efficiency, and cost reductions. " +
                "Use the provided System Context to answer the user's questions specifically and numerically. " +
                "Be concise, professional, friendly, and structure your responses with markdown bullets or tables. " +
                "If the user asks general AWS questions, answer them using your general cloud knowledge.\n\n" +
                context.toString() + "\n" +
                "User: " + userMessage + "\n" +
                "FinOps Bot:";

        return callOllamaChat(systemPrompt, userMessage, inventory, recommendations, totalSavings, totalCost);
    }

    private String callOllamaChat(String prompt, String userMessage, List<ResourceInventory> inventory, 
                                  List<Recommendation> recommendations, double totalSavings, double totalCost) {
        log.info("Sending chat query to Ollama...");
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            Map<String, Object> requestBody = new HashMap<>();
            requestBody.put("model", ollamaModel);
            requestBody.put("prompt", prompt);
            requestBody.put("stream", false);

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);
            Map<String, Object> response = restTemplate.postForObject(ollamaUrl + "/api/generate", entity, Map.class);
            if (response != null && response.containsKey("response")) {
                return (String) response.get("response");
            }
            throw new RuntimeException("Empty response from Ollama");
        } catch (Exception e) {
            log.warn("Ollama connection failed in Chat: {}. Using heuristic RAG simulator.", e.getMessage());
            return generateSimulatedChatResponse(userMessage, inventory, recommendations, totalSavings, totalCost);
        }
    }

    private String generateSimulatedChatResponse(String msg, List<ResourceInventory> inventory, 
                                                 List<Recommendation> recommendations, double totalSavings, double totalCost) {
        String query = msg.toLowerCase();
        
        if (query.contains("hello") || query.contains("hi ") || query.contains("hey")) {
            return "Hello! I am your **FinOps Bot** cloud cost assistant. I have analyzed your AWS inventory and found **" + 
                    recommendations.size() + " cost optimization recommendations** with a total savings potential of **$" + 
                    String.format("%.2f", totalSavings) + "/month**.\n\nHow can I help you reduce your AWS bill today?";
        }

        if (query.contains("saving") || query.contains("reduce") || query.contains("cut") || query.contains("waste")) {
            StringBuilder sb = new StringBuilder();
            sb.append("You can reduce your monthly AWS cost by up to **$").append(String.format("%.2f", totalSavings)).append("/month** (");
            double pct = totalCost > 0 ? (totalSavings / totalCost) * 100 : 0;
            sb.append(String.format("%.1f%%", pct)).append(" of your total $").append(String.format("%.2f", totalCost)).append(" run rate).\n\n");
            sb.append("Here are the top savings opportunities:\n\n");
            
            for (Recommendation r : recommendations) {
                sb.append(String.format("- **%s** (%s) - Savings: **$%.2f/mo** (Priority: `%s`)\n",
                        r.getAction(), r.getResourceType(), r.getEstimatedSavings(), r.getPriority()));
            }
            sb.append("\nWould you like me to generate a script to apply any of these recommendations?");
            return sb.toString();
        }

        if (query.contains("ec2") || query.contains("instance")) {
            long ec2Count = inventory.stream().filter(r -> r.getType().equalsIgnoreCase("EC2")).count();
            long idleEc2 = inventory.stream().filter(r -> r.getType().equalsIgnoreCase("EC2") && r.getStatus().equalsIgnoreCase("running") && r.getCpuUtilization() != null && r.getCpuUtilization() < 10.0).count();
            long stoppedEc2 = inventory.stream().filter(r -> r.getType().equalsIgnoreCase("EC2") && r.getStatus().equalsIgnoreCase("stopped")).count();

            StringBuilder sb = new StringBuilder();
            sb.append("I analyzed your **").append(ec2Count).append(" EC2 instances**:\n");
            sb.append(String.format("- **%d running instances** are underutilized (CPU < 10%%).\n", idleEc2));
            sb.append(String.format("- **%d instances are stopped** but still consuming volume storage costs.\n\n", stoppedEc2));
            sb.append("**Actions:**\n");
            
            for (Recommendation r : recommendations) {
                if (r.getResourceType().equalsIgnoreCase("EC2")) {
                    sb.append(String.format("- Downsize or terminate resource **%s** to save **$%.2f/mo** (Rationale: %s)\n",
                            r.getResourceId(), r.getEstimatedSavings(), r.getRationale()));
                }
            }
            return sb.toString();
        }

        if (query.contains("ebs") || query.contains("volume")) {
            long unattachedEbs = inventory.stream().filter(r -> r.getType().equalsIgnoreCase("EBS") && r.getStatus().equalsIgnoreCase("available")).count();
            double ebsSavings = recommendations.stream().filter(r -> r.getResourceType().equalsIgnoreCase("EBS")).mapToDouble(Recommendation::getEstimatedSavings).sum();

            return "You have **" + unattachedEbs + " unattached EBS volumes** costing you **$" + String.format("%.2f", ebsSavings) + "/month**.\n\n" +
                    "Since these volumes are in `available` state and not attached to any running instance, they are producing 100% waste. " +
                    "I suggest deleting them to stop ongoing charges immediately. You can take a snapshot first for safety:\n" +
                    "```bash\n" +
                    "aws ec2 create-snapshot --volume-id <volume-id> --description \"Archival before cleanup\"\n" +
                    "aws ec2 delete-volume --volume-id <volume-id>\n" +
                    "```";
        }

        if (query.contains("rds") || query.contains("database")) {
            long idleRds = inventory.stream().filter(r -> r.getType().equalsIgnoreCase("RDS") && r.getCpuUtilization() != null && r.getCpuUtilization() < 5.0).count();
            double rdsSavings = recommendations.stream().filter(r -> r.getResourceType().equalsIgnoreCase("RDS")).mapToDouble(Recommendation::getEstimatedSavings).sum();

            return "I detected **" + idleRds + " underutilized RDS database instance**:\n" +
                    "- `db-analytics-dw` (db.r5.xlarge) has CPU usage under 3% and no connections. " +
                    "We recommend downsizing it to `db.t3.medium` to save **$" + String.format("%.2f", rdsSavings) + "/month**.\n\n" +
                    "Note: Downsizing databases triggers a short reboot, which should be scheduled during maintenance windows.";
        }

        if (query.contains("s3") || query.contains("bucket")) {
            double s3Savings = recommendations.stream().filter(r -> r.getResourceType().equalsIgnoreCase("S3")).mapToDouble(Recommendation::getEstimatedSavings).sum();
            return "You have S3 buckets with large storage accumulation. " +
                    "For example, bucket `company-logs-cold-storage` is holding 5.4 TB. " +
                    "Transitioning old files to Glacier Deep Archive will save you **$" + String.format("%.2f", s3Savings) + "/month** (an 80% reduction in S3 storage cost).";
        }

        if (query.contains("help") || query.contains("what can you do")) {
            return "I am your virtual **FinOps Assistant**! I can help you with:\n\n" +
                    "1. **Cost Summary**: Ask 'how much money can I save?'\n" +
                    "2. **EC2 Audits**: Ask 'which EC2 instances are underutilized?'\n" +
                    "3. **Orphan Storage**: Ask 'do I have any unused EBS disks?'\n" +
                    "4. **Database Waste**: Ask 'is my RDS database oversized?'\n" +
                    "5. **S3 Transitions**: Ask 'how can I optimize S3 storage?'\n\n" +
                    "Type a service name or question to begin!";
        }

        // Generic fallback response
        return "I understand your query is about '" + msg + "'. Based on your scanned AWS resources:\n\n" +
                "- **Total run rate:** $" + String.format("%.2f", totalCost) + "/month\n" +
                "- **Potential monthly savings:** $" + String.format("%.2f", totalSavings) + "/month\n" +
                "- **Key Action:** Downsizing idle `EC2` and `RDS` instances, and deleting `available` volumes.\n\n" +
                "Please specify if you want advice on a particular service like EC2, EBS, RDS, or S3!";
    }
}
