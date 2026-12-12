package com.meridian.supplychain.service;

import com.meridian.supplychain.model.Feedback;
import com.meridian.supplychain.model.GoodsCondition;
import com.meridian.supplychain.model.OrderStatus;
import com.meridian.supplychain.model.SupplyOrder;
import com.meridian.supplychain.model.User;
import com.meridian.supplychain.repository.FeedbackRepository;
import com.meridian.supplychain.repository.OrderRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final OrderRepository orderRepository;

    public FeedbackService(FeedbackRepository feedbackRepository, OrderRepository orderRepository) {
        this.feedbackRepository = feedbackRepository;
        this.orderRepository = orderRepository;
    }

    public List<Feedback> findAllFeedback(Boolean resolvedFilter) {
        if (resolvedFilter != null) {
            return feedbackRepository.findByResolvedOrderByCreatedAtDesc(resolvedFilter);
        }
        return feedbackRepository.findAllByOrderByCreatedAtDesc();
    }

    public long countOpenFeedback() {
        return feedbackRepository.countByResolvedFalse();
    }

    @Transactional
    public Feedback submitFeedback(
            Long orderId,
            User buyer,
            int rating,
            GoodsCondition condition,
            String comment) {
        SupplyOrder order = orderRepository.findDetailedById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found."));

        if (!order.getBuyer().getId().equals(buyer.getId())) {
            throw new SecurityException("You can only submit feedback for your own orders.");
        }
        if (order.getStatus() != OrderStatus.DELIVERED) {
            throw new IllegalStateException("Feedback is only allowed after the order is delivered.");
        }
        if (feedbackRepository.existsByOrderId(orderId)) {
            throw new IllegalStateException("Feedback has already been submitted for this order.");
        }
        if (rating < 1 || rating > 5) {
            throw new IllegalArgumentException("Rating must be between 1 and 5.");
        }
        if (comment == null || comment.trim().length() < 3) {
            throw new IllegalArgumentException("Please enter inspection notes (at least 3 characters).");
        }

        Feedback feedback = new Feedback();
        feedback.setOrder(order);
        feedback.setBuyer(buyer);
        feedback.setRating(rating);
        feedback.setCondition(condition != null ? condition : GoodsCondition.INTACT);
        feedback.setComment(comment.trim());
        feedback.setAdminResponse("");
        feedback.setResolved(false);
        return feedbackRepository.save(feedback);
    }

    @Transactional
    public void respondToFeedback(Long feedbackId, String adminResponse, boolean resolved) {
        Feedback feedback = feedbackRepository.findById(feedbackId)
                .orElseThrow(() -> new IllegalArgumentException("Feedback entry not found."));
        feedback.setAdminResponse(adminResponse != null ? adminResponse.trim() : "");
        feedback.setResolved(resolved);
        feedbackRepository.save(feedback);
    }
}
