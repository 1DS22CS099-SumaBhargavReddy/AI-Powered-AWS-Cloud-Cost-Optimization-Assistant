package com.cloudcost.assistant.controller;

import com.cloudcost.assistant.dto.ChatRequest;
import com.cloudcost.assistant.dto.ChatResponse;
import com.cloudcost.assistant.service.ChatService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chatbot")
public class ChatbotController {

    private final ChatService chatService;

    public ChatbotController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping("/query")
    public ResponseEntity<ChatResponse> queryChatbot(@RequestBody ChatRequest request) {
        String answer = chatService.processChat(request.getAccountId(), request.getMessage());
        return ResponseEntity.ok(new ChatResponse(answer));
    }
}
