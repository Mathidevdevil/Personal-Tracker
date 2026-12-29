package com.plantracker.dashboard;

import com.plantracker.habit.HabitLog;
import com.plantracker.habit.HabitLogRepository;
import com.plantracker.task.Task;
import com.plantracker.task.TaskCategory;
import com.plantracker.task.TaskRepository;
import com.plantracker.user.CurrentUserService;
import com.plantracker.user.User;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

    public record DayStat(String date, String label, int total, int completed, int percent) {}
    public record MonthStat(int month, String label, int total, int completed, int percent) {}
    public record CategoryTimeStat(String category, int minutes, int taskCount) {}
    public record HeatmapCell(String date, int completedCount, int level) {}

    public record DashboardSummary(
            int year,
            int totalTasks,
            int completedTasks,
            int completionRate,
            int totalPlannedMinutes,
            int productiveDays,
            List<DayStat> weeklyStats,
            List<MonthStat> monthlyStats,
            List<CategoryTimeStat> categoryTime,
            List<HeatmapCell> heatmap
    ) {}

    private final TaskRepository taskRepository;
    private final HabitLogRepository habitLogRepository;
    private final CurrentUserService currentUserService;

    public DashboardService(
            TaskRepository taskRepository,
            HabitLogRepository habitLogRepository,
            CurrentUserService currentUserService) {
        this.taskRepository = taskRepository;
        this.habitLogRepository = habitLogRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public DashboardSummary getSummary(int year) {
        User user = currentUserService.getCurrentUser();
        LocalDate yearStart = LocalDate.of(year, 1, 1);
        LocalDate yearEnd = LocalDate.of(year, 12, 31);

        List<Task> allTasks = taskRepository.findByUserId(user.getId());
        List<Task> yearTasks = allTasks.stream()
                .filter(t -> t.getTaskDate().getYear() == year)
                .toList();

        int totalTasks = yearTasks.size();
        int completedTasks = (int) yearTasks.stream().filter(Task::isCompleted).count();
        int completionRate = totalTasks == 0 ? 0 : (int) Math.round((completedTasks * 100.0) / totalTasks);
        int totalPlannedMinutes = yearTasks.stream()
                .mapToInt(t -> t.getDurationMinutes() != null ? t.getDurationMinutes() : 30)
                .sum();

        // Weekly stats: last 7 days ending today
        LocalDate today = LocalDate.now();
        List<DayStat> weeklyStats = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            List<Task> dayTasks = allTasks.stream().filter(t -> t.getTaskDate().equals(d)).toList();
            int t = dayTasks.size();
            int c = (int) dayTasks.stream().filter(Task::isCompleted).count();
            int p = t == 0 ? 0 : (int) Math.round((c * 100.0) / t);
            String label = d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            weeklyStats.add(new DayStat(d.toString(), label, t, c, p));
        }

        // Monthly stats for selected year
        List<MonthStat> monthlyStats = new ArrayList<>();
        for (int m = 1; m <= 12; m++) {
            final int monthNum = m;
            List<Task> mTasks = yearTasks.stream()
                    .filter(t -> t.getTaskDate().getMonthValue() == monthNum)
                    .toList();
            int t = mTasks.size();
            int c = (int) mTasks.stream().filter(Task::isCompleted).count();
            int p = t == 0 ? 0 : (int) Math.round((c * 100.0) / t);
            String label = LocalDate.of(year, m, 1).getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            monthlyStats.add(new MonthStat(m, label, t, c, p));
        }

        // Time planned by category
        Map<TaskCategory, Integer> minutesByCat = new EnumMap<>(TaskCategory.class);
        Map<TaskCategory, Integer> countByCat = new EnumMap<>(TaskCategory.class);
        for (TaskCategory cat : TaskCategory.values()) {
            minutesByCat.put(cat, 0);
            countByCat.put(cat, 0);
        }
        for (Task task : yearTasks) {
            int mins = task.getDurationMinutes() != null ? task.getDurationMinutes() : 30;
            minutesByCat.merge(task.getCategory(), mins, Integer::sum);
            countByCat.merge(task.getCategory(), 1, Integer::sum);
        }
        List<CategoryTimeStat> categoryTime = Arrays.stream(TaskCategory.values())
                .map(cat -> new CategoryTimeStat(
                        cat.name().charAt(0) + cat.name().substring(1).toLowerCase(),
                        minutesByCat.get(cat),
                        countByCat.get(cat)))
                .toList();

        // Year heatmap combining completed tasks + completed habits
        Map<LocalDate, Integer> completedByDate = new HashMap<>();
        for (Task task : yearTasks) {
            if (task.isCompleted()) {
                completedByDate.merge(task.getTaskDate(), 1, Integer::sum);
            }
        }
        List<HabitLog> yearHabitLogs = habitLogRepository.findByUserIdAndLogDateBetween(user.getId(), yearStart, yearEnd);
        for (HabitLog log : yearHabitLogs) {
            if (log.isCompleted()) {
                completedByDate.merge(log.getLogDate(), 1, Integer::sum);
            }
        }

        List<HeatmapCell> heatmap = new ArrayList<>();
        int productiveDays = 0;
        for (LocalDate d = yearStart; !d.isAfter(yearEnd); d = d.plusDays(1)) {
            int count = completedByDate.getOrDefault(d, 0);
            if (count > 0) productiveDays++;
            int level = count == 0 ? 0 : count == 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4;
            heatmap.add(new HeatmapCell(d.toString(), count, level));
        }

        return new DashboardSummary(
                year,
                totalTasks,
                completedTasks,
                completionRate,
                totalPlannedMinutes,
                productiveDays,
                weeklyStats,
                monthlyStats,
                categoryTime,
                heatmap
        );
    }
}
