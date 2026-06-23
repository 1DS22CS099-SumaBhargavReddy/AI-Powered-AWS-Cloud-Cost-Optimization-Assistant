package com.cloudcost.assistant.service;

import com.cloudcost.assistant.model.AwsAccount;
import com.cloudcost.assistant.model.CostReport;
import com.cloudcost.assistant.model.ResourceInventory;
import com.cloudcost.assistant.model.Recommendation;
import com.cloudcost.assistant.repository.CostReportRepository;
import com.cloudcost.assistant.repository.ResourceInventoryRepository;
import com.cloudcost.assistant.repository.RecommendationRepository;
import com.lowagie.text.*;
import com.lowagie.text.Font;
import com.lowagie.text.pdf.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class ReportService {

    private static final Logger log = LoggerFactory.getLogger(ReportService.class);

    private final ResourceInventoryRepository inventoryRepository;
    private final RecommendationRepository recommendationRepository;
    private final CostReportRepository reportRepository;

    public ReportService(ResourceInventoryRepository inventoryRepository,
                         RecommendationRepository recommendationRepository,
                         CostReportRepository reportRepository) {
        this.inventoryRepository = inventoryRepository;
        this.recommendationRepository = recommendationRepository;
        this.reportRepository = reportRepository;
    }

    @Transactional
    public CostReport generatePdfReport(AwsAccount account) {
        log.info("Generating PDF cost report for AWS account: {}", account.getAccountName());
        
        List<ResourceInventory> inventory = inventoryRepository.findByAccountId(account.getId());
        List<Recommendation> recommendations = recommendationRepository.findByAccountIdAndStatus(account.getId(), "ACTIVE");

        double totalSavings = recommendations.stream().mapToDouble(Recommendation::getEstimatedSavings).sum();
        int totalResources = inventory.size();

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 36, 36, 54, 54);

        try {
            PdfWriter.getInstance(document, out);
            document.open();

            // Colors
            Color primaryColor = new Color(30, 41, 59); // Slate 800
            Color accentColor = new Color(14, 165, 233); // Sky 500
            Color grayColor = new Color(100, 116, 139); // Slate 500
            Color headerBg = new Color(241, 245, 249); // Slate 100
            Color borderGlow = new Color(224, 242, 254); // Light sky blue

            // Fonts
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 22, primaryColor);
            Font subtitleFont = FontFactory.getFont(FontFactory.HELVETICA, 12, grayColor);
            Font sectionFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, primaryColor);
            Font boldFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, primaryColor);
            Font normalFont = FontFactory.getFont(FontFactory.HELVETICA, 10, primaryColor);
            Font whiteFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.WHITE);
            Font calloutFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, Color.BLACK);

            // Document Header
            Paragraph title = new Paragraph("AWS Cloud Cost Optimization Audit", titleFont);
            title.setSpacingAfter(4);
            document.add(title);

            Paragraph subtitle = new Paragraph("Account: " + account.getAccountName() + " | Region: " + account.getRegion() + " | Date: " + 
                    LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")), subtitleFont);
            subtitle.setSpacingAfter(20);
            document.add(subtitle);

            // Add Divider Line
            Paragraph line = new Paragraph("----------------------------------------------------------------------------------------------------------------------------------", subtitleFont);
            line.setSpacingAfter(15);
            document.add(line);

            // Savings KPI Callout Card
            PdfPTable kpiTable = new PdfPTable(2);
            kpiTable.setWidthPercentage(100);
            kpiTable.setWidths(new float[]{1f, 1.3f});
            kpiTable.setSpacingAfter(25);

            PdfPCell c1 = new PdfPCell();
            c1.setBackgroundColor(borderGlow);
            c1.setPadding(12);
            c1.setBorderColor(accentColor);
            c1.setBorderWidth(1.5f);
            c1.addElement(new Paragraph("TOTAL RESOURCES SCANNED", subtitleFont));
            c1.addElement(new Paragraph(String.valueOf(totalResources) + " Resources", calloutFont));

            PdfPCell c2 = new PdfPCell();
            c2.setBackgroundColor(new Color(240, 253, 244)); // Light green
            c2.setPadding(12);
            c2.setBorderColor(new Color(34, 197, 94)); // Green 500
            c2.setBorderWidth(1.5f);
            c2.addElement(new Paragraph("ESTIMATED MONTHLY SAVINGS", FontFactory.getFont(FontFactory.HELVETICA, 10, new Color(22, 163, 74))));
            c2.addElement(new Paragraph(String.format("$%.2f / month", totalSavings), FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, new Color(21, 128, 61))));

            kpiTable.addCell(c1);
            kpiTable.addCell(c2);
            document.add(kpiTable);

            // Section 1: Resource Inventory
            Paragraph sec1 = new Paragraph("📊 Resource Inventory Summary", sectionFont);
            sec1.setSpacingAfter(10);
            document.add(sec1);

            PdfPTable invTable = new PdfPTable(6);
            invTable.setWidthPercentage(100);
            invTable.setWidths(new float[]{1.5f, 2.5f, 1f, 1f, 1f, 1f});
            invTable.setSpacingAfter(25);

            String[] invHeaders = {"Resource Type", "Resource ID / Name", "Status", "Size/Type", "CPU / Conns", "Monthly Cost"};
            for (String h : invHeaders) {
                PdfPCell cell = new PdfPCell(new Paragraph(h, whiteFont));
                cell.setBackgroundColor(primaryColor);
                cell.setPadding(6);
                cell.setHorizontalAlignment(Element.ALIGN_LEFT);
                invTable.addCell(cell);
            }

            for (ResourceInventory res : inventory) {
                invTable.addCell(new PdfPCell(new Paragraph(res.getType(), normalFont)));
                String nameDisplay = res.getResourceName() != null && !res.getResourceName().isEmpty() 
                        ? res.getResourceName() + " (" + res.getResourceId() + ")" 
                        : res.getResourceId();
                invTable.addCell(new PdfPCell(new Paragraph(nameDisplay, FontFactory.getFont(FontFactory.HELVETICA, 8, primaryColor))));
                invTable.addCell(new PdfPCell(new Paragraph(res.getStatus(), normalFont)));
                
                String sizeType = "";
                if (res.getInstanceType() != null) sizeType = res.getInstanceType();
                else if (res.getStorageSizeGb() != null) sizeType = String.format("%.0f GB", res.getStorageSizeGb());
                invTable.addCell(new PdfPCell(new Paragraph(sizeType, normalFont)));

                String metric = "-";
                if (res.getCpuUtilization() != null) metric = String.format("%.1f%%", res.getCpuUtilization());
                else if (res.getConnectionsCount() != null) metric = String.format("Conn: %d", res.getConnectionsCount());
                invTable.addCell(new PdfPCell(new Paragraph(metric, normalFont)));

                invTable.addCell(new PdfPCell(new Paragraph(String.format("$%.2f", res.getMonthlyCost()), normalFont)));
            }
            document.add(invTable);

            // Section 2: AI Recommendations
            Paragraph sec2 = new Paragraph("💡 Cost Saving Recommendations", sectionFont);
            sec2.setSpacingAfter(10);
            document.add(sec2);

            PdfPTable recTable = new PdfPTable(5);
            recTable.setWidthPercentage(100);
            recTable.setWidths(new float[]{1f, 1.2f, 2.8f, 1f, 1f});
            recTable.setSpacingAfter(15);

            String[] recHeaders = {"Type", "Priority", "Recommended Action", "Est. Savings", "Status"};
            for (String h : recHeaders) {
                PdfPCell cell = new PdfPCell(new Paragraph(h, whiteFont));
                cell.setBackgroundColor(primaryColor);
                cell.setPadding(6);
                cell.setHorizontalAlignment(Element.ALIGN_LEFT);
                recTable.addCell(cell);
            }

            for (Recommendation rec : recommendations) {
                recTable.addCell(new PdfPCell(new Paragraph(rec.getResourceType(), normalFont)));
                
                PdfPCell prioCell = new PdfPCell(new Paragraph(rec.getPriority(), boldFont));
                if (rec.getPriority().equalsIgnoreCase("HIGH")) {
                    prioCell.setBackgroundColor(new Color(254, 226, 226)); // light red
                } else if (rec.getPriority().equalsIgnoreCase("MEDIUM")) {
                    prioCell.setBackgroundColor(new Color(254, 243, 199)); // light amber
                } else {
                    prioCell.setBackgroundColor(new Color(241, 245, 249)); // gray
                }
                prioCell.setPadding(4);
                recTable.addCell(prioCell);

                recTable.addCell(new PdfPCell(new Paragraph(rec.getAction() + "\n" + rec.getRationale(), FontFactory.getFont(FontFactory.HELVETICA, 8, primaryColor))));
                recTable.addCell(new PdfPCell(new Paragraph(String.format("$%.2f/mo", rec.getEstimatedSavings()), boldFont)));
                recTable.addCell(new PdfPCell(new Paragraph(rec.getStatus(), normalFont)));
            }
            document.add(recTable);

            // Section 3: Summary Disclaimer
            Paragraph disc = new Paragraph("This report represents cost optimization policies based on rule metrics and FinOps best practices. Downsizing operations can affect application performance. Please perform adequate stress tests and review configurations in a staging sandbox prior to deploying adjustments in your production VPC.", subtitleFont);
            disc.setSpacingBefore(30);
            document.add(disc);

            document.close();
        } catch (Exception e) {
            log.error("Error generating PDF: {}", e.getMessage(), e);
        }

        byte[] pdfBytes = out.toByteArray();
        
        // Save PDF report instance in database
        CostReport report = CostReport.builder()
                .accountId(account.getId())
                .reportName("AWS-Cost-Optimization-Report-" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd-HH-mm")))
                .generatedAt(LocalDateTime.now())
                .pdfData(pdfBytes)
                .estimatedSavings(totalSavings)
                .totalResources(totalResources)
                .build();

        return reportRepository.save(report);
    }
}
