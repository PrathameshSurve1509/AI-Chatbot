package com.aichatbot.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Service
public class OllamaService {

    private final RestClient ollamaClient;
    private final RestClient groqClient;

    @Value("${ai.provider:ollama}")
    private String aiProvider;

    @Value("${groq.api.key:}")
    private String groqApiKey;

    @Value("${groq.model:llama-3.1-8b-instant}")
    private String groqModel;

    public OllamaService(RestClient.Builder builder) {

        this.ollamaClient = builder.clone()
                .baseUrl("http://localhost:11434")
                .build();

        this.groqClient = builder.clone()
                .baseUrl("https://api.groq.com/openai/v1")
                .build();
    }

    public String getAnswer(String question) {

        if ("groq".equalsIgnoreCase(aiProvider)) {
            return getGroqAnswer(question);
        }

        if ("ollama".equalsIgnoreCase(aiProvider)) {
            return getOllamaAnswer(question);
        }

        throw new IllegalStateException(
                "Unsupported AI provider"
        );
    }

    // Local AI - Ollama
    private String getOllamaAnswer(String question) {

        Map<String, Object> request = Map.of(
                "model", "llama3.2",
                "prompt", question,
                "stream", false
        );

        Map response = ollamaClient.post()
                .uri("/api/generate")
                .body(request)
                .retrieve()
                .body(Map.class);

        if (response == null
                || response.get("response") == null) {

            throw new RuntimeException(
                    "No response received from Ollama"
            );
        }

        return response.get("response").toString();
    }

    // Cloud AI - Groq
    private String getGroqAnswer(String question) {

        if (groqApiKey == null || groqApiKey.isBlank()) {
            throw new IllegalStateException(
                    "Groq API key is missing"
            );
        }

        Map<String, Object> request = Map.of(
                "model", groqModel,
                "messages", List.of(
                        Map.of(
                                "role", "user",
                                "content", question
                        )
                ),
                "temperature", 0.7,
                "max_completion_tokens", 2048,
                "stream", false
        );

        Map response = groqClient.post()
                .uri("/chat/completions")
                .header(
                        "Authorization",
                        "Bearer " + groqApiKey
                )
                .body(request)
                .retrieve()
                .body(Map.class);

        if (response == null
                || !(response.get("choices")
                instanceof List<?> choices)
                || choices.isEmpty()) {

            throw new RuntimeException(
                    "No response received from Groq"
            );
        }

        if (choices.get(0) instanceof Map<?, ?> choice
                && choice.get("message")
                instanceof Map<?, ?> message
                && message.get("content")
                instanceof String content) {

            return content;
        }

        throw new RuntimeException(
                "Invalid response received from Groq"
        );
    }
}