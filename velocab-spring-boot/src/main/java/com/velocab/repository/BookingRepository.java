package com.velocab.repository;

import com.velocab.model.Booking;
import com.velocab.model.BookingStatus;
import com.velocab.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    List<Booking> findByRiderOrderByCreatedAtDesc(User rider);
    List<Booking> findAllByOrderByCreatedAtDesc();
    long countByStatus(BookingStatus status);
    long countByStatusIn(Collection<BookingStatus> statuses);

    @Query("SELECT COALESCE(SUM(b.estimatedFare), 0) FROM Booking b WHERE b.status = com.velocab.model.BookingStatus.COMPLETED")
    BigDecimal sumCompletedFares();
}
