package com.plantracker.goal;

import com.plantracker.exception.BadRequestException;
import com.plantracker.exception.ResourceNotFoundException;
import com.plantracker.task.Task;
import com.plantracker.task.TaskCategory;
import com.plantracker.task.TaskRepository;
import com.plantracker.user.CurrentUserService;
import com.plantracker.user.User;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GoalService {

    public record YearlyGoalRequest(
            @NotBlank(message = "Goal title is required")
            @Size(max = 160)
            String title,
            @Size(max = 2000)
            String description,
            @NotNull(message = "Category is required")
            TaskCategory category,
            @Min(2024) @Max(2100)
            Short year,
            GoalStatus status
    ) {}

    public record MonthlyGoalRequest(
            @NotBlank(message = "Monthly goal title is required")
            @Size(max = 160)
            String title,
            @NotNull @Min(1) @Max(12)
            Byte month,
            GoalStatus status
    ) {}

    public record MonthlyGoalResponse(
            Long id,
            Long yearlyGoalId,
            String title,
            Short year,
            Byte month,
            GoalStatus status,
            int linkedTasks,
            int completedTasks,
            int percent
    ) {}

    public record YearlyGoalResponse(
            Long id,
            String title,
            String description,
            TaskCategory category,
            Short year,
            GoalStatus status,
            int linkedTasks,
            int completedTasks,
            int percent,
            List<MonthlyGoalResponse> monthlyGoals
    ) {}

    private final YearlyGoalRepository yearlyRepo;
    private final MonthlyGoalRepository monthlyRepo;
    private final TaskRepository taskRepository;
    private final CurrentUserService currentUserService;

    public GoalService(
            YearlyGoalRepository yearlyRepo,
            MonthlyGoalRepository monthlyRepo,
            TaskRepository taskRepository,
            CurrentUserService currentUserService) {
        this.yearlyRepo = yearlyRepo;
        this.monthlyRepo = monthlyRepo;
        this.taskRepository = taskRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public List<YearlyGoalResponse> listGoals(short year) {
        User user = currentUserService.getCurrentUser();
        List<Task> allUserTasks = taskRepository.findByUserId(user.getId());

        return yearlyRepo.findByUserIdAndYearOrderByIdAsc(user.getId(), year)
                .stream()
                .map(yg -> toYearlyResponse(yg, allUserTasks))
                .toList();
    }

    @Transactional
    public YearlyGoalResponse createYearly(YearlyGoalRequest request) {
        User user = currentUserService.getCurrentUser();
        YearlyGoal goal = new YearlyGoal();
        goal.setUser(user);
        goal.setTitle(request.title().trim());
        goal.setDescription(request.description() != null ? request.description().trim() : null);
        goal.setCategory(request.category());
        goal.setYear(request.year() != null ? request.year() : (short) 2027);
        goal.setStatus(request.status() != null ? request.status() : GoalStatus.IN_PROGRESS);
        return toYearlyResponse(yearlyRepo.save(goal), List.of());
    }

    @Transactional
    public YearlyGoalResponse updateYearly(Long id, YearlyGoalRequest request) {
        User user = currentUserService.getCurrentUser();
        YearlyGoal goal = yearlyRepo.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Yearly goal not found"));
        goal.setTitle(request.title().trim());
        goal.setDescription(request.description() != null ? request.description().trim() : null);
        goal.setCategory(request.category());
        if (request.year() != null) goal.setYear(request.year());
        if (request.status() != null) goal.setStatus(request.status());
        List<Task> allUserTasks = taskRepository.findByUserId(user.getId());
        return toYearlyResponse(yearlyRepo.save(goal), allUserTasks);
    }

    @Transactional
    public void deleteYearly(Long id) {
        User user = currentUserService.getCurrentUser();
        YearlyGoal goal = yearlyRepo.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Yearly goal not found"));
        yearlyRepo.delete(goal);
    }

    @Transactional
    public MonthlyGoalResponse createMonthly(Long yearlyId, MonthlyGoalRequest request) {
        User user = currentUserService.getCurrentUser();
        YearlyGoal yearly = yearlyRepo.findByIdAndUserId(yearlyId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Yearly goal not found"));
        if (request.month() == null || request.month() < 1 || request.month() > 12) {
            throw new BadRequestException("Month must be between 1 and 12");
        }
        MonthlyGoal mg = new MonthlyGoal();
        mg.setUser(user);
        mg.setYearlyGoal(yearly);
        mg.setTitle(request.title().trim());
        mg.setYear(yearly.getYear());
        mg.setMonth(request.month());
        mg.setStatus(request.status() != null ? request.status() : GoalStatus.IN_PROGRESS);
        return toMonthlyResponse(monthlyRepo.save(mg), List.of());
    }

    @Transactional
    public MonthlyGoalResponse updateMonthly(Long id, MonthlyGoalRequest request) {
        User user = currentUserService.getCurrentUser();
        MonthlyGoal mg = monthlyRepo.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Monthly goal not found"));
        mg.setTitle(request.title().trim());
        mg.setMonth(request.month());
        if (request.status() != null) mg.setStatus(request.status());
        List<Task> tasks = taskRepository.findByUserIdAndMonthlyGoalId(user.getId(), mg.getId());
        return toMonthlyResponse(monthlyRepo.save(mg), tasks);
    }

    @Transactional
    public void deleteMonthly(Long id) {
        User user = currentUserService.getCurrentUser();
        MonthlyGoal mg = monthlyRepo.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Monthly goal not found"));
        monthlyRepo.delete(mg);
    }

    private YearlyGoalResponse toYearlyResponse(YearlyGoal yg, List<Task> allUserTasks) {
        List<MonthlyGoal> monthlyList = monthlyRepo.findByYearlyGoalIdOrderByMonthAscIdAsc(yg.getId());
        List<MonthlyGoalResponse> monthlyResponses = monthlyList.stream()
                .map(mg -> {
                    List<Task> mTasks = allUserTasks.stream()
                            .filter(t -> mg.getId().equals(t.getMonthlyGoalId()))
                            .toList();
                    return toMonthlyResponse(mg, mTasks);
                })
                .toList();

        List<Long> monthlyIds = monthlyList.stream().map(MonthlyGoal::getId).toList();
        List<Task> linkedTasks = allUserTasks.stream()
                .filter(t -> yg.getId().equals(t.getYearlyGoalId())
                        || (t.getMonthlyGoalId() != null && monthlyIds.contains(t.getMonthlyGoalId())))
                .toList();

        int total = linkedTasks.size();
        int done = (int) linkedTasks.stream().filter(Task::isCompleted).count();
        int percent;
        if (total > 0) {
            percent = (int) Math.round((done * 100.0) / total);
        } else if (!monthlyList.isEmpty()) {
            long completedMonths = monthlyList.stream()
                    .filter(m -> m.getStatus() == GoalStatus.COMPLETED)
                    .count();
            percent = (int) Math.round((completedMonths * 100.0) / monthlyList.size());
        } else {
            percent = yg.getStatus() == GoalStatus.COMPLETED ? 100 : 0;
        }

        return new YearlyGoalResponse(
                yg.getId(),
                yg.getTitle(),
                yg.getDescription(),
                yg.getCategory(),
                yg.getYear(),
                yg.getStatus(),
                total,
                done,
                percent,
                monthlyResponses
        );
    }

    private MonthlyGoalResponse toMonthlyResponse(MonthlyGoal mg, List<Task> tasks) {
        int total = tasks.size();
        int done = (int) tasks.stream().filter(Task::isCompleted).count();
        int percent = total > 0
                ? (int) Math.round((done * 100.0) / total)
                : (mg.getStatus() == GoalStatus.COMPLETED ? 100 : 0);
        return new MonthlyGoalResponse(
                mg.getId(),
                mg.getYearlyGoal().getId(),
                mg.getTitle(),
                mg.getYear(),
                mg.getMonth(),
                mg.getStatus(),
                total,
                done,
                percent
        );
    }
}
