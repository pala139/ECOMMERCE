package com.ecommerce.service;

import com.ecommerce.dto.OrderDTO;
import com.ecommerce.exception.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class OrderAssistantToolsTest {
    private final OrderService orders = mock(OrderService.class);

    @Test void scopesEveryLookupToTheServerSuppliedIdentity() {
        OrderDTO order = new OrderDTO();
        order.setId(12L); order.setStatus("CONFIRMED"); order.setTotalAmount(new BigDecimal("4000.00"));
        when(orders.getOrderById(12L, "owner@example.com")).thenReturn(order);
        var tool = new OrderAssistantTools(orders, "owner@example.com");
        var summary = tool.getMyOrder(12).order();
        assertEquals("CONFIRMED", summary.status());
        assertEquals("INR", summary.currency());
        verify(orders).getOrderById(12L, "owner@example.com");
    }

    @Test void anotherUsersOrderHasTheSameResultAsAMissingOrder() {
        when(orders.getOrderById(12L, "other@example.com"))
            .thenThrow(new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
        var result = new OrderAssistantTools(orders, "other@example.com").getMyOrder(12);
        assertNull(result.order());
        assertEquals("Order not found for your account", result.result());
    }

    @Test void separateRequestsKeepTheirOwnIdentityAndBoundListSize() {
        when(orders.getUserOrders(anyString(), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));
        new OrderAssistantTools(orders, "a@example.com").listMyRecentOrders();
        new OrderAssistantTools(orders, "b@example.com").listMyRecentOrders();
        verify(orders).getUserOrders(eq("a@example.com"), argThat(p -> p.getPageSize() == 5));
        verify(orders).getUserOrders(eq("b@example.com"), argThat(p -> p.getPageSize() == 5));
    }

    @Test void boundsRepeatedModelLookups() {
        var tool = new OrderAssistantTools(orders, "owner@example.com");
        for (int i = 0; i < 4; i++) tool.getMyOrder(0);
        assertThrows(IllegalStateException.class, () -> tool.getMyOrder(0));
        verifyNoInteractions(orders);
    }
}
