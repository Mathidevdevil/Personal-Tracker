package com.plantracker.task;

import com.plantracker.task.dto.DayTasksResponse;
import com.plantracker.task.dto.TaskRequest;
import com.plantracker.task.dto.TaskResponse;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public DayTasksResponse getDayTasks(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        LocalDate target = date != null ? date : LocalDate.now();
        return taskService.getDayTasks(target);
    }

    @GetMapping("/range")
    public List<TaskResponse> getTasksInRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return taskService.getTasksInRange(start, end);
    }

    @PostMapping("/{id}/move-tomorrow")
    public TaskResponse moveToNextDay(@PathVariable Long id) {
        return taskService.moveToNextDay(id);
    }

    @PostMapping("/move-unfinished-tomorrow")
    public Map<String, Integer> moveUnfinishedToNextDay(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        LocalDate target = date != null ? date : LocalDate.now();
        int moved = taskService.moveUnfinishedToNextDay(target);
        return Map.of("movedCount", moved);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TaskResponse createTask(@Valid @RequestBody TaskRequest request) {
        return taskService.createTask(request);
    }

    @PutMapping("/{id}")
    public TaskResponse updateTask(@PathVariable Long id, @Valid @RequestBody TaskRequest request) {
        return taskService.updateTask(id, request);
    }

    @PatchMapping("/{id}/toggle")
    public TaskResponse toggleComplete(@PathVariable Long id) {
        return taskService.toggleComplete(id);
    }

    @PatchMapping("/{id}/top-three")
    public TaskResponse toggleTopThree(@PathVariable Long id) {
        return taskService.toggleTopThree(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTask(@PathVariable Long id) {
        taskService.deleteTask(id);
    }
}
