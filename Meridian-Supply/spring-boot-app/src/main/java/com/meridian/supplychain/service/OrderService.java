package com.meridian.supplychain.service;

import com.meridian.supplychain.model.OrderStatus;
import com.meridian.supplychain.model.Product;
import com.meridian.supplychain.model.SupplyOrder;
import com.meridian.supplychain.model.User;
import com.meridian.supplychain.repository.OrderRepository;
import com.meridian.supplychain.repository.ProductRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;

    public OrderService(OrderRepository orderRepository, ProductRepository productRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
    }

    public List<SupplyOrder> findAllOrders(OrderStatus statusFilter) {
        if (statusFilter != null) {
            return orderRepository.findByStatusOrderByCreatedAtDesc(statusFilter);
        }
        return orderRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<SupplyOrder> findOrdersForBuyer(Long buyerId) {
        return orderRepository.findByBuyerIdOrderByCreatedAtDesc(buyerId);
    }

    public SupplyOrder getDetailedOrderOrThrow(Long orderId) {
        return orderRepository.findDetailedById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found."));
    }

    public long countPendingOrders() {
        return orderRepository.countByStatus(OrderStatus.PENDING);
    }

    @Transactional
    public SupplyOrder placeOrder(User buyer, Long productId, int quantity, String shippingAddress, String notes) {
        if (quantity < 1 || quantity > 10000) {
            throw new IllegalArgumentException("Quantity must be between 1 and 10,000 units.");
        }
        if (shippingAddress == null || shippingAddress.trim().length() < 5) {
            throw new IllegalArgumentException("Please provide a valid shipping address.");
        }

        Product product = productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found."));

        if (!product.isActive()) {
            throw new IllegalStateException("This product is currently inactive and cannot be ordered.");
        }
        if (product.getStockQuantity() < quantity) {
            throw new IllegalStateException("Only " + product.getStockQuantity() + " units available in stock.");
        }

        // Atomic stock deduction inside the same database transaction
        product.setStockQuantity(product.getStockQuantity() - quantity);
        productRepository.save(product);

        SupplyOrder order = new SupplyOrder();
        order.setOrderNumber("ORD-" + ThreadLocalRandom.current().nextInt(100000, 999999));
        order.setBuyer(buyer);
        order.setProduct(product);
        order.setQuantity(quantity);
        order.setUnitPrice(product.getUnitPrice());
        order.setTotalAmount(product.getUnitPrice().multiply(BigDecimal.valueOf(quantity)));
        order.setShippingAddress(shippingAddress.trim());
        order.setNotes(notes != null ? notes.trim() : "");
        order.setStatus(OrderStatus.PENDING);
        order.setTrackingCode("");

        return orderRepository.save(order);
    }

    @Transactional
    public void cancelPendingOrderByBuyer(Long orderId, User buyer) {
        SupplyOrder order = getDetailedOrderOrThrow(orderId);
        if (!order.getBuyer().getId().equals(buyer.getId())) {
            throw new SecurityException("You are not authorized to cancel this order.");
        }
        if (order.getStatus() != OrderStatus.PENDING) {
            throw new IllegalStateException("Only Pending orders can be cancelled.");
        }

        Product product = productRepository.findByIdForUpdate(order.getProduct().getId())
                .orElseThrow(() -> new IllegalArgumentException("Associated product not found."));
        product.setStockQuantity(product.getStockQuantity() + order.getQuantity());
        productRepository.save(product);

        order.setStatus(OrderStatus.CANCELLED);
        orderRepository.save(order);
    }

    @Transactional
    public void adminUpdateOrderStatus(Long orderId, OrderStatus nextStatus, String trackingCode) {
        SupplyOrder order = getDetailedOrderOrThrow(orderId);
        OrderStatus previous = order.getStatus();

        boolean restoreStock = nextStatus == OrderStatus.CANCELLED
                && previous != OrderStatus.CANCELLED
                && previous != OrderStatus.DELIVERED;

        if (restoreStock) {
            Product product = productRepository.findByIdForUpdate(order.getProduct().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Associated product not found."));
            product.setStockQuantity(product.getStockQuantity() + order.getQuantity());
            productRepository.save(product);
        }

        order.setStatus(nextStatus);
        order.setTrackingCode(trackingCode != null ? trackingCode.trim() : "");
        orderRepository.save(order);
    }
}
