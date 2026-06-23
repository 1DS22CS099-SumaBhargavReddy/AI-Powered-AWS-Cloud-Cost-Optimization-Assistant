package com.cloudcost.assistant.controller;

import com.cloudcost.assistant.dto.RecommendationResponse;
import com.cloudcost.assistant.model.Recommendation;
import com.cloudcost.assistant.repository.RecommendationRepository;
import com.cloudcost.assistant.service.GenAiService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recommendations")
public class RecommendationController {

    private final RecommendationRepository recommendationRepository;
    private final GenAiService genAiService;

    public RecommendationController(RecommendationRepository recommendationRepository, GenAiService genAiService) {
        this.recommendationRepository = recommendationRepository;
        this.genAiService = genAiService;
    }

    @GetMapping("/{accountId}")
    public ResponseEntity<RecommendationResponse> getRecommendations(@PathVariable Long accountId) {
        List<Recommendation> list = recommendationRepository.findByAccountIdAndStatus(accountId, "ACTIVE");
        double totalSavings = list.stream().mapToDouble(Recommendation::getEstimatedSavings).sum();
        return ResponseEntity.ok(new RecommendationResponse(totalSavings, list));
    }

    @PostMapping("/apply/{recommendationId}")
    public ResponseEntity<?> applyRecommendation(@PathVariable Long recommendationId) {
        Recommendation rec = recommendationRepository.findById(recommendationId).orElse(null);
        if (rec == null) {
            return ResponseEntity.notFound().build();
        }
        rec.setStatus("APPLIED");
        recommendationRepository.save(rec);
        return ResponseEntity.ok("Recommendation applied successfully (Simulated Cloud Optimization).");
    }

    @PostMapping("/ignore/{recommendationId}")
    public ResponseEntity<?> ignoreRecommendation(@PathVariable Long recommendationId) {
        Recommendation rec = recommendationRepository.findById(recommendationId).orElse(null);
        if (rec == null) {
            return ResponseEntity.notFound().build();
        }
        rec.setStatus("IGNORED");
        recommendationRepository.save(rec);
        return ResponseEntity.ok("Recommendation marked as ignored.");
    }

    @GetMapping("/audit/{accountId}")
    public ResponseEntity<String> getAiAuditReport(@PathVariable Long accountId) {
        String auditReport = genAiService.generateRecommendationAudit(accountId);
        return ResponseEntity.ok(auditReport);
    }
}
