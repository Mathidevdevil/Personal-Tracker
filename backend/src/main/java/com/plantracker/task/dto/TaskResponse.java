package com.plantracker.task.dto;

import com.plantracker.task.Task;
import com.plantracker.task.TaskCategory;
import com.plantracker.task.TaskPriority;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record TaskResponse(
        Long id,
        String title,
        TaskCategory category,
        TaskPriority priority,
        LocalDate taskDate,
        LocalTime plannedTime,
        Integer durationMinutes,
        String notes,
        boolean isTopThree,
        boolean completed,
        LocalDateTime completedAt,
        boolean reminderEnabled,
        Long yearlyGoalId,
        Long monthlyGoalId
) {
    public static TaskResponse from(Task task) {
        return new TaskResponse(
                task.getId(),
                task.getTitle(),
                task.getCategory(),
                task.getPriority(),
                task.getTaskDate(),
                task.getPlannedTime(),
                task.getDurationMinutes(),
                task.getNotes(),
                task.isTopThree(),
                task.isCompleted(),
                task.getCompletedAt(),
                task.isReminderEnabled(),
                task.getYearlyGoalId(),
                task.getMonthlyGoalId()
        );
    }
}
