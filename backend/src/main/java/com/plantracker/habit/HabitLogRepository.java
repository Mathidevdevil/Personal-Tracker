package com.plantracker.habit;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HabitLogRepository extends JpaRepository<HabitLog, Long> {
    List<HabitLog> findByHabitIdAndCompletedTrueOrderByLogDateDesc(Long habitId);
    List<HabitLog> findByUserIdAndLogDateBetween(Long userId, LocalDate start, LocalDate end);
    List<HabitLog> findByUserIdOrderByLogDateDesc(Long userId);
    Optional<HabitLog> findByHabitIdAndLogDate(Long habitId, LocalDate logDate);
}
