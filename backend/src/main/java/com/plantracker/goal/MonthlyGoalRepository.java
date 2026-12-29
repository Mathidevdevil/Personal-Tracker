package com.plantracker.goal;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MonthlyGoalRepository extends JpaRepository<MonthlyGoal, Long> {
    List<MonthlyGoal> findByYearlyGoalIdOrderByMonthAscIdAsc(Long yearlyGoalId);
    List<MonthlyGoal> findByUserIdAndYearOrderByMonthAscIdAsc(Long userId, Short year);
    Optional<MonthlyGoal> findByIdAndUserId(Long id, Long userId);
}
