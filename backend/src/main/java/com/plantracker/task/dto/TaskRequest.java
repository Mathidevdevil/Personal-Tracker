package com.plantracker.task.dto;

import com.plantracker.task.TaskCategory;
import com.plantracker.task.TaskPriority;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalTime;

public record TaskRequest(
        @NotBlank(message = "Task title is required")
        @Size(max = 160, message = "Title must be at most 160 characters")
        String title,

        @NotNull(message = "Category is required")
        TaskCategory category,

        @NotNull(message = "Priority is required")
        TaskPriority priority,

        @NotNull(message = "Date is required")
        LocalDate taskDate,

        LocalTime plannedTime,

        @Min(value = 5, message = "Duration must be at least 5 minutes")
        @Max(value = 720, message = "Duration must be at most 720 minutes")
        Integer durationMinutes,

        @Size(max = 2000, message = "Notes must be at most 2000 characters")
        String notes,

        Boolean isTopThree,

        Boolean reminderEnabled,

        Long yearlyGoalId,

        Long monthlyGoalId
) {}
