package com.meridian.supplychain.repository;

import com.meridian.supplychain.model.OrderStatus;
import com.meridian.supplychain.model.SupplyOrder;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<SupplyOrder, Long> {

    @EntityGraph(attributePaths = {"buyer", "product", "feedback"})
    List<SupplyOrder> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"buyer", "product", "feedback"})
    List<SupplyOrder> findByStatusOrderByCreatedAtDesc(OrderStatus status);

    @EntityGraph(attributePaths = {"buyer", "product", "feedback"})
    List<SupplyOrder> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);

    @EntityGraph(attributePaths = {"buyer", "product", "feedback"})
    Optional<SupplyOrder> findDetailedById(Long id);

    long countByStatus(OrderStatus status);
}
