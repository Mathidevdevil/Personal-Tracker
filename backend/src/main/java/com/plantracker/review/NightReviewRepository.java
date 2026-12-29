package com.plantracker.review;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NightReviewRepository extends JpaRepository<NightReview, Long> {
    Optional<NightReview> findByUserIdAndReviewDate(Long userId, LocalDate reviewDate);
    List<NightReview> findByUserIdOrderByReviewDateDesc(Long userId);
}
