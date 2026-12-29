package com.plantracker.goal;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface YearlyGoalRepository extends JpaRepository<YearlyGoal, Long> {
    List<YearlyGoal> findByUserIdAndYearOrderByIdAsc(Long userId, Short year);
    List<YearlyGoal> findByUserIdOrderByYearDescIdAsc(Long userId);
    Optional<YearlyGoal> findByIdAndUserId(Long id, Long userId);
}
