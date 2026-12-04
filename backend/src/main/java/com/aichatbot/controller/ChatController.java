package com.aichatbot.controller;

import com.aichatbot.model.ChatMessage;
import com.aichatbot.repository.ChatMessageRepository;
import com.aichatbot.service.OllamaService;

import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/chat")
@CrossOrigin(origins = "http://localhost:3000")
public class ChatController {

    private final OllamaService ollamaService;
    private final ChatMessageRepository chatMessageRepository;

    public ChatController(
            OllamaService ollamaService,
            ChatMessageRepository chatMessageRepository) {

        this.ollamaService = ollamaService;
        this.chatMessageRepository = chatMessageRepository;
    }

    // Send message to AI
    @PostMapping
    public Map<String, String> chat(
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        String question = request.get("message");
        String chatId = request.get("chatId");

        // Get verified user ID from JWT
        String userId = authentication.getName();

        if (question == null || question.trim().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Message cannot be empty");
        }

        if (chatId == null || chatId.trim().isEmpty()) {
            chatId = UUID.randomUUID().toString();
        }

        // STEP 1: Retrieve authenticated user's previous messages
        List<ChatMessage> previousMessages =
                chatMessageRepository
                        .findByUserIdAndChatIdOrderByCreatedAtAsc(
                                userId, chatId);

        // STEP 2: Determine chat title
        String chatTitle = previousMessages.stream()
                .map(ChatMessage::getChatTitle)
                .filter(title -> title != null && !title.isBlank())
                .findFirst()
                .orElse(null);

        // Generate default title if no saved title exists
        if (chatTitle == null) {

            String firstMessage = previousMessages.stream()
                    .filter(msg -> "user".equals(msg.getRole()))
                    .map(ChatMessage::getText)
                    .findFirst()
                    .orElse(question);

            chatTitle = firstMessage.substring(
                    0, Math.min(firstMessage.length(), 25));
        }

        System.out.println("========== CHAT MEMORY DEBUG ==========");
        System.out.println("Previous messages found: "
                + previousMessages.size());
        System.out.println("=======================================");

        // STEP 3: Build conversation history
        String conversation = previousMessages.stream()
                .map(msg -> msg.getRole() + ": " + msg.getText())
                .collect(Collectors.joining("\n"));

        // STEP 4: Build AI prompt
        String prompt =
                "You are a helpful AI assistant. " +
                "Use the conversation history to answer questions. " +
                "If the user shared their name, remember it.\n\n" +
                "Previous conversation:\n" +
                conversation +
                "\n\nCurrent user message: " + question +
                "\nAssistant response:";

        // STEP 5: Save current user message
        ChatMessage userMessage = new ChatMessage(
                chatId,
                "user",
                question
        );

        userMessage.setUserId(userId);
        userMessage.setChatTitle(chatTitle);

        chatMessageRepository.save(userMessage);

        // STEP 6: Get AI response
        String answer = ollamaService.getAnswer(prompt);

        // STEP 7: Save AI response
        ChatMessage aiMessage = new ChatMessage(
                chatId,
                "assistant",
                answer
        );

        aiMessage.setUserId(userId);
        aiMessage.setChatTitle(chatTitle);

        chatMessageRepository.save(aiMessage);

        // STEP 8: Return response
        return Map.of(
                "reply", answer,
                "chatId", chatId,
                "chatTitle", chatTitle
        );
    }

    // Get authenticated user's chat history
    @GetMapping("/history")
    public List<ChatMessage> getChatHistory(
            Authentication authentication) {

        String userId = authentication.getName();

        return chatMessageRepository
                .findByUserIdOrderByCreatedAtAsc(userId);
    }

    // Rename chat
    @PutMapping("/{chatId}/rename")
    public Map<String, String> renameChat(
            @PathVariable String chatId,
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        String userId = authentication.getName();
        String newTitle = request.get("title");

        // Validate new title
        if (newTitle == null || newTitle.trim().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Chat title cannot be empty");
        }

        newTitle = newTitle.trim();

        if (newTitle.length() > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Chat title cannot exceed 100 characters");
        }

        // Retrieve only this user's chat messages
        List<ChatMessage> messages =
                chatMessageRepository
                        .findByUserIdAndChatIdOrderByCreatedAtAsc(
                                userId, chatId);

        // Verify chat exists and belongs to the user
        if (messages.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Chat not found");
        }

        // Update title for all messages in this conversation
        for (ChatMessage message : messages) {
            message.setChatTitle(newTitle);
        }

        chatMessageRepository.saveAll(messages);

        return Map.of(
                "message", "Chat renamed successfully",
                "chatId", chatId,
                "chatTitle", newTitle
        );
    }

    // Delete chat
    @DeleteMapping("/{chatId}")
    public Map<String, String> deleteChat(
            @PathVariable String chatId,
            Authentication authentication) {

        String userId = authentication.getName();

        // Delete only messages belonging to authenticated user
        long deletedCount =
                chatMessageRepository
                        .deleteByUserIdAndChatId(userId, chatId);

        if (deletedCount == 0) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Chat not found");
        }

        return Map.of(
                "message", "Chat deleted successfully",
                "chatId", chatId
        );
    }
}