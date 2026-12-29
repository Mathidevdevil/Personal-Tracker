package com.plantracker.habit;

import com.plantracker.exception.ResourceNotFoundException;
import com.plantracker.task.TaskCategory;
import com.plantracker.user.CurrentUserService;
import com.plantracker.user.User;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class HabitService {

    public record HabitRequest(
            @NotBlank(message = "Habit name is required")
            @Size(max = 120, message = "Name must be at most 120 characters")
            String name,

            @Size(max = 255, message = "Description must be at most 255 characters")
            String description,

            @NotNull(message = "Category is required")
            TaskCategory category,

            @Size(max = 7)
            String color
    ) {}

    public record HabitResponse(
            Long id,
            String name,
            String description,
            TaskCategory category,
            String color,
            boolean completedOnDate,
            int currentStreak
    ) {}

    private final HabitRepository habitRepository;
    private final HabitLogRepository habitLogRepository;
    private final CurrentUserService currentUserService;

    public HabitService(
            HabitRepository habitRepository,
            HabitLogRepository habitLogRepository,
            CurrentUserService currentUserService) {
        this.habitRepository = habitRepository;
        this.habitLogRepository = habitLogRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public List<HabitResponse> listHabits(LocalDate date) {
        User user = currentUserService.getCurrentUser();
        return habitRepository.findByUserIdAndArchivedFalseOrderByIdAsc(user.getId())
                .stream()
                .map(h -> toResponse(h, date))
                .toList();
    }

    @Transactional
    public HabitResponse createHabit(HabitRequest request) {
        User user = currentUserService.getCurrentUser();
        Habit habit = new Habit();
        habit.setUser(user);
        habit.setName(request.name().trim());
        habit.setDescription(request.description() != null ? request.description().trim() : null);
        habit.setCategory(request.category());
        habit.setColor(request.color() != null && !request.color().isBlank() ? request.color() : "#34d399");
        return toResponse(habitRepository.save(habit), LocalDate.now());
    }

    @Transactional
    public HabitResponse updateHabit(Long id, HabitRequest request) {
        User user = currentUserService.getCurrentUser();
        Habit habit = getOwnedHabit(id, user.getId());
        habit.setName(request.name().trim());
        habit.setDescription(request.description() != null ? request.description().trim() : null);
        habit.setCategory(request.category());
        if (request.color() != null && !request.color().isBlank()) {
            habit.setColor(request.color());
        }
        return toResponse(habitRepository.save(habit), LocalDate.now());
    }

    @Transactional
    public HabitResponse toggleHabit(Long id, LocalDate date) {
        User user = currentUserService.getCurrentUser();
        Habit habit = getOwnedHabit(id, user.getId());

        HabitLog log = habitLogRepository.findByHabitIdAndLogDate(habit.getId(), date).orElse(null);
        if (log == null) {
            log = new HabitLog();
            log.setUser(user);
            log.setHabit(habit);
            log.setLogDate(date);
            log.setCompleted(true);
        } else {
            log.setCompleted(!log.isCompleted());
        }
        habitLogRepository.save(log);
        return toResponse(habit, date);
    }

    @Transactional
    public void deleteHabit(Long id) {
        User user = currentUserService.getCurrentUser();
        Habit habit = getOwnedHabit(id, user.getId());
        habit.setArchived(true);
        habitRepository.save(habit);
    }

    private Habit getOwnedHabit(Long id, Long userId) {
        return habitRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Habit not found"));
    }

    private HabitResponse toResponse(Habit habit, LocalDate referenceDate) {
        List<HabitLog> completedLogs = habitLogRepository.findByHabitIdAndCompletedTrueOrderByLogDateDesc(habit.getId());
        Set<LocalDate> doneDates = new HashSet<>();
        for (HabitLog log : completedLogs) {
            doneDates.add(log.getLogDate());
        }
        boolean completedOnDate = doneDates.contains(referenceDate);

        // Compute streak counting backwards from referenceDate (or yesterday if not ticked today)
        int streak = 0;
        LocalDate cursor = doneDates.contains(referenceDate) ? referenceDate : referenceDate.minusDays(1);
        while (doneDates.contains(cursor)) {
            streak++;
            cursor = cursor.minusDays(1);
        }

        return new HabitResponse(
                habit.getId(),
                habit.getName(),
                habit.getDescription(),
                habit.getCategory(),
                habit.getColor(),
                completedOnDate,
                streak
        );
    }
}
