package com.aichatbot.controller;

import com.aichatbot.model.ChatMessage;
import com.aichatbot.repository.ChatMessageRepository;
import com.aichatbot.service.OllamaService;
import com.aichatbot.service.RateLimitService;

import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;
import java.util.List;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private static final int MAX_MESSAGE_LENGTH = 4000;
    private static final int MAX_HISTORY_LENGTH = 12000;

    private final OllamaService ollamaService;
    private final ChatMessageRepository chatMessageRepository;
    private final RateLimitService rateLimitService;

    public ChatController(
            OllamaService ollamaService,
            ChatMessageRepository chatMessageRepository,
            RateLimitService rateLimitService) {

        this.ollamaService = ollamaService;
        this.chatMessageRepository = chatMessageRepository;
        this.rateLimitService = rateLimitService;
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

        // Validate message
        if (question == null || question.trim().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Message cannot be empty");
        }

        if (question.length() > MAX_MESSAGE_LENGTH) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Message cannot exceed 4000 characters");
        }

        if (chatId != null && chatId.length() > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid chat ID");
        }

        // Apply AI rate limits
        if (!rateLimitService.allowChat(userId)) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "AI usage limit reached. Please try again later.");
        }

        if (chatId == null || chatId.trim().isEmpty()) {
            chatId = UUID.randomUUID().toString();
        }

        // Retrieve authenticated user's previous messages
        List<ChatMessage> previousMessages =
                chatMessageRepository
                        .findByUserIdAndChatIdOrderByCreatedAtAsc(
                                userId, chatId);

        // Determine chat title
        String chatTitle = previousMessages.stream()
                .map(ChatMessage::getChatTitle)
                .filter(title -> title != null && !title.isBlank())
                .findFirst()
                .orElse(null);

        // Generate default title
        if (chatTitle == null) {

            String firstMessage = previousMessages.stream()
                    .filter(msg -> "user".equals(msg.getRole()))
                    .map(ChatMessage::getText)
                    .findFirst()
                    .orElse(question);

            chatTitle = firstMessage.substring(
                    0, Math.min(firstMessage.length(), 25));
        }

        // Build limited conversation history
        StringBuilder conversation = new StringBuilder();

        for (int i = previousMessages.size() - 1; i >= 0; i--) {

            ChatMessage message = previousMessages.get(i);

            String entry =
                    message.getRole() + ": " +
                    message.getText() + "\n";

            int remaining =
                    MAX_HISTORY_LENGTH - conversation.length();

            if (remaining <= 0) {
                break;
            }

            if (entry.length() > remaining) {

                if (conversation.length() == 0) {
                    conversation.insert(
                            0,
                            entry.substring(0, remaining)
                    );
                }

                break;
            }

            conversation.insert(0, entry);
        }

        // Build AI prompt
        String prompt =
                "You are a helpful AI assistant. " +
                "Use the conversation history to answer questions. " +
                "If the user shared their name, remember it.\n\n" +
                "Previous conversation:\n" +
                conversation +
                "\n\nCurrent user message: " + question +
                "\nAssistant response:";

        // Save current user message
        ChatMessage userMessage = new ChatMessage(
                chatId,
                "user",
                question
        );

        userMessage.setUserId(userId);
        userMessage.setChatTitle(chatTitle);

        chatMessageRepository.save(userMessage);

        // Get AI response
        String answer = ollamaService.getAnswer(prompt);

        // Save AI response
        ChatMessage aiMessage = new ChatMessage(
                chatId,
                "assistant",
                answer
        );

        aiMessage.setUserId(userId);
        aiMessage.setChatTitle(chatTitle);

        chatMessageRepository.save(aiMessage);

        // Return response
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

        List<ChatMessage> messages =
                chatMessageRepository
                        .findByUserIdAndChatIdOrderByCreatedAtAsc(
                                userId, chatId);

        if (messages.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Chat not found");
        }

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