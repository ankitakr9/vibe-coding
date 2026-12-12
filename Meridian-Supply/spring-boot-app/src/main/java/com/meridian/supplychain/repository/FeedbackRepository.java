package com.meridian.supplychain.repository;

import com.meridian.supplychain.model.Feedback;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {

    @EntityGraph(attributePaths = {"order", "order.product", "buyer"})
    List<Feedback> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"order", "order.product", "buyer"})
    List<Feedback> findByResolvedOrderByCreatedAtDesc(boolean resolved);

    boolean existsByOrderId(Long orderId);

    long countByResolvedFalse();
}
