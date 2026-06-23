package com.cloudcost.assistant.controller;

import com.cloudcost.assistant.dto.ConnectRequest;
import com.cloudcost.assistant.model.AwsAccount;
import com.cloudcost.assistant.model.ResourceInventory;
import com.cloudcost.assistant.model.User;
import com.cloudcost.assistant.repository.AwsAccountRepository;
import com.cloudcost.assistant.repository.ResourceInventoryRepository;
import com.cloudcost.assistant.repository.UserRepository;
import com.cloudcost.assistant.service.AwsScannerService;
import com.cloudcost.assistant.service.EncryptionService;
import com.cloudcost.assistant.service.RulesEngineService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/aws")
public class AwsController {

    private final AwsAccountRepository accountRepository;
    private final ResourceInventoryRepository inventoryRepository;
    private final UserRepository userRepository;
    private final EncryptionService encryptionService;
    private final AwsScannerService scannerService;
    private final RulesEngineService rulesEngineService;

    public AwsController(AwsAccountRepository accountRepository,
                         ResourceInventoryRepository inventoryRepository,
                         UserRepository userRepository,
                         EncryptionService encryptionService,
                         AwsScannerService scannerService,
                         RulesEngineService rulesEngineService) {
        this.accountRepository = accountRepository;
        this.inventoryRepository = inventoryRepository;
        this.userRepository = userRepository;
        this.encryptionService = encryptionService;
        this.scannerService = scannerService;
        this.rulesEngineService = rulesEngineService;
    }

    private Long getCurrentUserId(Principal principal) {
        String username = principal.getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Current user not found"));
        return user.getId();
    }

    @PostMapping("/connect")
    public ResponseEntity<?> connectAccount(@RequestBody ConnectRequest request, Principal principal) {
        try {
            Long userId = getCurrentUserId(principal);

            // Encrypt AWS keys before saving
            String encryptedAccessKey = encryptionService.encrypt(request.getAccessKey());
            String encryptedSecretKey = encryptionService.encrypt(request.getSecretKey());

            AwsAccount account = AwsAccount.builder()
                    .userId(userId)
                    .accountName(request.getAccountName())
                    .region(request.getRegion())
                    .accessKey(encryptedAccessKey)
                    .secretKey(encryptedSecretKey)
                    .mock(request.isMock())
                    .build();

            AwsAccount saved = accountRepository.save(account);
            
            // Automatically run initial scan and rules evaluation upon connection
            scannerService.scanAccount(saved);
            rulesEngineService.evaluateRules(saved.getId());

            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error connecting AWS account: " + e.getMessage());
        }
    }

    @GetMapping("/accounts")
    public ResponseEntity<List<AwsAccount>> getAccounts(Principal principal) {
        Long userId = getCurrentUserId(principal);
        List<AwsAccount> accounts = accountRepository.findByUserId(userId);
        return ResponseEntity.ok(accounts);
    }

    @PostMapping("/scan/{accountId}")
    public ResponseEntity<?> triggerScan(@PathVariable Long accountId, Principal principal) {
        try {
            AwsAccount account = accountRepository.findById(accountId)
                    .orElseThrow(() -> new RuntimeException("AWS Account not found"));

            // Verify security ownership
            if (!account.getUserId().equals(getCurrentUserId(principal))) {
                return ResponseEntity.status(403).body("Access denied to this AWS account resource.");
            }

            // Run scan and rules evaluation
            List<ResourceInventory> inventory = scannerService.scanAccount(account);
            rulesEngineService.evaluateRules(account.getId());

            return ResponseEntity.ok("Successfully scanned " + inventory.size() + " resources.");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Scanning failed: " + e.getMessage());
        }
    }

    @GetMapping("/resources/{accountId}")
    public ResponseEntity<?> getResources(@PathVariable Long accountId, Principal principal) {
        try {
            AwsAccount account = accountRepository.findById(accountId)
                    .orElseThrow(() -> new RuntimeException("AWS Account not found"));

            if (!account.getUserId().equals(getCurrentUserId(principal))) {
                return ResponseEntity.status(403).body("Access denied to resources.");
            }

            List<ResourceInventory> inventory = inventoryRepository.findByAccountId(accountId);
            return ResponseEntity.ok(inventory);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
