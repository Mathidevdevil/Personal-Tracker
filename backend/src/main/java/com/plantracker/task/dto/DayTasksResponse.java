package com.plantracker.task.dto;

import java.time.LocalDate;
import java.util.List;

public record DayTasksResponse(
        LocalDate date,
        int total,
        int completed,
        int percent,
        List<TaskResponse> topThree,
        List<TaskResponse> tasks
) {}
