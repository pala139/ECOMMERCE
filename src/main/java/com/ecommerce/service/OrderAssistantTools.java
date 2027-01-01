package com.ecommerce.service;

import com.ecommerce.dto.OrderDTO;
import com.ecommerce.exception.ApiException;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

/** One instance per chat request. The model cannot supply or override the owner. */
public final class OrderAssistantTools {
    private final OrderService orders;
    private final String email;
    private final AtomicInteger calls = new AtomicInteger();

    public OrderAssistantTools(OrderService orders, String email) {
        this.orders = orders;
        this.email = email;
    }

    @Tool(description = "Get an order's current status and total by numeric order ID, for the logged-in customer only. No delivery estimates are available.")
    public OrderLookup getMyOrder(long orderId) {
        checkBudget();
        if (orderId < 1) return new OrderLookup("Order ID must be positive", null);
        try {
            return new OrderLookup("Found", summary(orders.getOrderById(orderId, email)));
        } catch (ApiException ex) {
            if (ex.getStatus() == HttpStatus.NOT_FOUND) {
                return new OrderLookup("Order not found for your account", null);
            }
            throw ex;
        }
    }

    @Tool(description = "List the logged-in customer's five most recent orders, with IDs, current statuses and totals.")
    public List<OrderSummary> listMyRecentOrders() {
        checkBudget();
        return orders.getUserOrders(email, PageRequest.of(0, 5, Sort.by(Sort.Direction.DESC, "id")))
            .map(OrderAssistantTools::summary).getContent();
    }

    private void checkBudget() {
        if (calls.incrementAndGet() > 4) throw new IllegalStateException("Order lookup limit reached");
    }

    private static OrderSummary summary(OrderDTO order) {
        return new OrderSummary(order.getId(), order.getStatus(), order.getTotalAmount(), "INR");
    }

    public record OrderSummary(Long id, String status, BigDecimal totalAmount, String currency) {}
    public record OrderLookup(String result, OrderSummary order) {}
}
