package com.aichatbot.repository;

import com.aichatbot.model.ChatMessage;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ChatMessageRepository
        extends MongoRepository<ChatMessage, String> {

    List<ChatMessage> findByChatIdOrderByCreatedAtAsc(
            String chatId);

    List<ChatMessage> findAllByOrderByCreatedAtAsc();

    List<ChatMessage> findByUserIdOrderByCreatedAtAsc(
            String userId);

    List<ChatMessage> findByUserIdAndChatIdOrderByCreatedAtAsc(
            String userId, String chatId);

    // Check whether the chat belongs to the user
    boolean existsByUserIdAndChatId(
            String userId, String chatId);

    // Delete messages belonging to the user's chat
    long deleteByUserIdAndChatId(
            String userId, String chatId);
}