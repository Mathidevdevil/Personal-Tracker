package com.plantracker.export;

import com.plantracker.goal.YearlyGoal;
import com.plantracker.goal.YearlyGoalRepository;
import com.plantracker.habit.Habit;
import com.plantracker.habit.HabitRepository;
import com.plantracker.review.NightReview;
import com.plantracker.review.NightReviewRepository;
import com.plantracker.task.Task;
import com.plantracker.task.TaskRepository;
import com.plantracker.user.CurrentUserService;
import com.plantracker.user.User;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/export")
public class ExportController {

    private final CurrentUserService currentUserService;
    private final TaskRepository taskRepository;
    private final HabitRepository habitRepository;
    private final NightReviewRepository reviewRepository;
    private final YearlyGoalRepository goalRepository;

    public ExportController(
            CurrentUserService currentUserService,
            TaskRepository taskRepository,
            HabitRepository habitRepository,
            NightReviewRepository reviewRepository,
            YearlyGoalRepository goalRepository) {
        this.currentUserService = currentUserService;
        this.taskRepository = taskRepository;
        this.habitRepository = habitRepository;
        this.reviewRepository = reviewRepository;
        this.goalRepository = goalRepository;
    }

    @GetMapping("/csv")
    public ResponseEntity<byte[]> exportCsv(@RequestParam(defaultValue = "all") String type) {
        User user = currentUserService.getCurrentUser();
        StringBuilder sb = new StringBuilder();
        sb.append("type,date,title,category,priority,status,minutes,notes\n");

        if ("all".equals(type) || "tasks".equals(type)) {
            List<Task> tasks = taskRepository.findByUserId(user.getId());
            for (Task t : tasks) {
                sb.append("task,")
                        .append(csv(t.getTaskDate())).append(',')
                        .append(csv(t.getTitle())).append(',')
                        .append(csv(t.getCategory())).append(',')
                        .append(csv(t.getPriority())).append(',')
                        .append(t.isCompleted() ? "COMPLETED" : "OPEN").append(',')
                        .append(t.getDurationMinutes() != null ? t.getDurationMinutes() : 30).append(',')
                        .append(csv(t.getNotes())).append('\n');
            }
        }
        if ("all".equals(type) || "habits".equals(type)) {
            List<Habit> habits = habitRepository.findByUserIdOrderByIdAsc(user.getId());
            for (Habit h : habits) {
                sb.append("habit,,")
                        .append(csv(h.getName())).append(',')
                        .append(csv(h.getCategory())).append(",,")
                        .append(h.isArchived() ? "ARCHIVED" : "ACTIVE").append(",,")
                        .append(csv(h.getDescription())).append('\n');
            }
        }
        if ("all".equals(type) || "reviews".equals(type)) {
            List<NightReview> reviews = reviewRepository.findByUserIdOrderByReviewDateDesc(user.getId());
            for (NightReview r : reviews) {
                sb.append("review,")
                        .append(csv(r.getReviewDate())).append(',')
                        .append(csv(r.getTomorrowFirstTask())).append(",,,REVIEWED,,")
                        .append(csv("Well: " + safe(r.getWentWell()) + " | Improve: " + safe(r.getDidntGoWell())))
                        .append('\n');
            }
        }
        if ("all".equals(type) || "goals".equals(type)) {
            List<YearlyGoal> goals = goalRepository.findByUserIdOrderByYearDescIdAsc(user.getId());
            for (YearlyGoal g : goals) {
                sb.append("goal,")
                        .append(g.getYear()).append(',')
                        .append(csv(g.getTitle())).append(',')
                        .append(csv(g.getCategory())).append(",,")
                        .append(csv(g.getStatus())).append(",,")
                        .append(csv(g.getDescription())).append('\n');
            }
        }

        byte[] bytes = sb.toString().getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"plan-tracker-export.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(bytes);
    }

    private String safe(String value) {
        return value == null ? "" : value;
    }

    private String csv(Object value) {
        if (value == null) return "";
        String s = String.valueOf(value).replace("\"", "\"\"");
        if (s.contains(",") || s.contains("\"") || s.contains("\n") || s.contains("\r")) {
            return "\"" + s + "\"";
        }
        return s;
    }
}
