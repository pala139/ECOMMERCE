package com.ecommerce.service;

import com.ecommerce.exception.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.model.Generation;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.http.HttpStatus;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AssistantServiceTest {
    @Test void returnsOnlyTheModelAnswer() {
        ChatModel model = mock(ChatModel.class);
        when(model.call(any(Prompt.class))).thenReturn(new ChatResponse(
            List.of(new Generation(new AssistantMessage("Your order is confirmed.")))));
        var service = new AssistantService(ChatClient.builder(model), mock(OrderService.class));
        assertEquals("Your order is confirmed.", service.chat("owner@example.com", "Order 12 status?"));
    }

    @Test void modelFailureIsSanitizedAndDoesNotLeaveTheAssistantBusy() {
        ChatModel model = mock(ChatModel.class);
        when(model.call(any(Prompt.class))).thenThrow(new IllegalStateException("private provider details"));
        var service = new AssistantService(ChatClient.builder(model), mock(OrderService.class));
        for (int i = 0; i < 2; i++) {
            var error = assertThrows(ApiException.class,
                () -> service.chat("owner@example.com", "List my orders"));
            assertEquals(HttpStatus.SERVICE_UNAVAILABLE, error.getStatus());
            assertFalse(error.getMessage().contains("private provider details"));
        }
    }

    @Test void emptyModelAnswerIsAnUnavailableResponse() {
        ChatModel model = mock(ChatModel.class);
        when(model.call(any(Prompt.class))).thenReturn(new ChatResponse(
            List.of(new Generation(new AssistantMessage("")))));
        var service = new AssistantService(ChatClient.builder(model), mock(OrderService.class));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE,
            assertThrows(ApiException.class, () -> service.chat("owner@example.com", "Hello")).getStatus());
    }
}
