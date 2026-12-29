package com.plantracker.task;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TaskRepository extends JpaRepository<Task, Long> {

    @Query("""
            SELECT t FROM Task t
            WHERE t.user.id = :userId AND t.taskDate = :date
            ORDER BY t.completed ASC,
                     t.topThree DESC,
                     CASE t.priority
                         WHEN com.plantracker.task.TaskPriority.HIGH THEN 1
                         WHEN com.plantracker.task.TaskPriority.MEDIUM THEN 2
                         ELSE 3
                     END ASC,
                     t.plannedTime ASC NULLS LAST,
                     t.id ASC
            """)
    List<Task> findDayTasks(@Param("userId") Long userId, @Param("date") LocalDate date);

    @Query("""
            SELECT t FROM Task t
            WHERE t.user.id = :userId AND t.taskDate BETWEEN :start AND :end
            ORDER BY t.taskDate ASC,
                     t.completed ASC,
                     t.plannedTime ASC NULLS LAST,
                     t.id ASC
            """)
    List<Task> findTasksInRange(
            @Param("userId") Long userId,
            @Param("start") LocalDate start,
            @Param("end") LocalDate end);

    List<Task> findByUserIdAndTaskDateAndCompletedFalse(Long userId, LocalDate taskDate);

    List<Task> findByUserId(Long userId);

    List<Task> findByUserIdAndYearlyGoalId(Long userId, Long yearlyGoalId);

    List<Task> findByUserIdAndMonthlyGoalId(Long userId, Long monthlyGoalId);

    Optional<Task> findByIdAndUserId(Long id, Long userId);

    long countByUserIdAndTaskDateAndTopThreeTrue(Long userId, LocalDate taskDate);
}
