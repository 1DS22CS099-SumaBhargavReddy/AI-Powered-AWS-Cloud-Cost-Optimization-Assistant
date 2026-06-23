package com.cloudcost.assistant.controller;

import com.cloudcost.assistant.model.AwsAccount;
import com.cloudcost.assistant.model.CostReport;
import com.cloudcost.assistant.repository.AwsAccountRepository;
import com.cloudcost.assistant.repository.CostReportRepository;
import com.cloudcost.assistant.service.ReportService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final CostReportRepository reportRepository;
    private final AwsAccountRepository accountRepository;
    private final ReportService reportService;

    public ReportController(CostReportRepository reportRepository,
                            AwsAccountRepository accountRepository,
                            ReportService reportService) {
        this.reportRepository = reportRepository;
        this.accountRepository = accountRepository;
        this.reportService = reportService;
    }

    @PostMapping("/generate/{accountId}")
    public ResponseEntity<?> generateReport(@PathVariable Long accountId) {
        try {
            AwsAccount account = accountRepository.findById(accountId)
                    .orElseThrow(() -> new RuntimeException("AWS Account not found"));

            CostReport report = reportService.generatePdfReport(account);
            
            Map<String, Object> summary = new HashMap<>();
            summary.put("id", report.getId());
            summary.put("reportName", report.getReportName());
            summary.put("generatedAt", report.getGeneratedAt());
            summary.put("estimatedSavings", report.getEstimatedSavings());
            summary.put("totalResources", report.getTotalResources());

            return ResponseEntity.ok(summary);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Failed to generate report: " + e.getMessage());
        }
    }

    @GetMapping("/history/{accountId}")
    public ResponseEntity<?> getReportsHistory(@PathVariable Long accountId) {
        List<CostReport> list = reportRepository.findByAccountIdOrderByGeneratedAtDesc(accountId);
        
        // Map to a list of maps excluding the large pdfData byte array
        List<Map<String, Object>> projection = list.stream().map(report -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", report.getId());
            map.put("reportName", report.getReportName());
            map.put("generatedAt", report.getGeneratedAt());
            map.put("estimatedSavings", report.getEstimatedSavings());
            map.put("totalResources", report.getTotalResources());
            return map;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(projection);
    }

    @GetMapping("/download/{reportId}")
    public ResponseEntity<byte[]> downloadReport(@PathVariable Long reportId) {
        CostReport report = reportRepository.findById(reportId).orElse(null);
        if (report == null || report.getPdfData() == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null);
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDispositionFormData("attachment", report.getReportName() + ".pdf");
        headers.setContentLength(report.getPdfData().length);

        return new ResponseEntity<>(report.getPdfData(), headers, HttpStatus.OK);
    }
}
