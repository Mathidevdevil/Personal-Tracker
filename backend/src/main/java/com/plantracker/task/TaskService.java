package com.plantracker.task;

import com.plantracker.exception.BadRequestException;
import com.plantracker.exception.ResourceNotFoundException;
import com.plantracker.task.dto.DayTasksResponse;
import com.plantracker.task.dto.TaskRequest;
import com.plantracker.task.dto.TaskResponse;
import com.plantracker.user.CurrentUserService;
import com.plantracker.user.User;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TaskService {

    private static final int MAX_TOP_THREE = 3;

    private final TaskRepository taskRepository;
    private final CurrentUserService currentUserService;

    public TaskService(TaskRepository taskRepository, CurrentUserService currentUserService) {
        this.taskRepository = taskRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public DayTasksResponse getDayTasks(LocalDate date) {
        User user = currentUserService.getCurrentUser();
        List<TaskResponse> tasks = taskRepository.findDayTasks(user.getId(), date)
                .stream()
                .map(TaskResponse::from)
                .toList();

        int total = tasks.size();
        int completed = (int) tasks.stream().filter(TaskResponse::completed).count();
        int percent = total == 0 ? 0 : (int) Math.round((completed * 100.0) / total);
        List<TaskResponse> topThree = tasks.stream().filter(TaskResponse::isTopThree).toList();

        return new DayTasksResponse(date, total, completed, percent, topThree, tasks);
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksInRange(LocalDate start, LocalDate end) {
        if (end.isBefore(start)) {
            throw new BadRequestException("End date must be on or after start date");
        }
        User user = currentUserService.getCurrentUser();
        return taskRepository.findTasksInRange(user.getId(), start, end)
                .stream()
                .map(TaskResponse::from)
                .toList();
    }

    @Transactional
    public TaskResponse moveToNextDay(Long id) {
        User user = currentUserService.getCurrentUser();
        Task task = getOwnedTask(id, user.getId());
        if (task.isCompleted()) {
            throw new BadRequestException("Completed tasks cannot be moved");
        }
        task.setTaskDate(task.getTaskDate().plusDays(1));
        task.setTopThree(false);
        return TaskResponse.from(taskRepository.save(task));
    }

    @Transactional
    public int moveUnfinishedToNextDay(LocalDate date) {
        User user = currentUserService.getCurrentUser();
        List<Task> unfinished = taskRepository.findByUserIdAndTaskDateAndCompletedFalse(user.getId(), date);
        LocalDate nextDay = date.plusDays(1);
        for (Task task : unfinished) {
            task.setTaskDate(nextDay);
            task.setTopThree(false);
        }
        taskRepository.saveAll(unfinished);
        return unfinished.size();
    }

    @Transactional
    public TaskResponse createTask(TaskRequest request) {
        User user = currentUserService.getCurrentUser();
        boolean topThree = Boolean.TRUE.equals(request.isTopThree());
        if (topThree) {
            ensureTopThreeLimit(user.getId(), request.taskDate());
        }

        Task task = new Task();
        task.setUser(user);
        applyRequest(task, request);
        task.setTopThree(topThree);

        return TaskResponse.from(taskRepository.save(task));
    }

    @Transactional
    public TaskResponse updateTask(Long id, TaskRequest request) {
        User user = currentUserService.getCurrentUser();
        Task task = getOwnedTask(id, user.getId());

        boolean wantsTopThree = request.isTopThree() != null ? request.isTopThree() : task.isTopThree();
        boolean dateChanged = !task.getTaskDate().equals(request.taskDate());
        if (wantsTopThree && (!task.isTopThree() || dateChanged)) {
            ensureTopThreeLimit(user.getId(), request.taskDate());
        }

        applyRequest(task, request);
        task.setTopThree(wantsTopThree);
        return TaskResponse.from(taskRepository.save(task));
    }

    @Transactional
    public TaskResponse toggleComplete(Long id) {
        User user = currentUserService.getCurrentUser();
        Task task = getOwnedTask(id, user.getId());
        boolean nextState = !task.isCompleted();
        task.setCompleted(nextState);
        task.setCompletedAt(nextState ? LocalDateTime.now() : null);
        return TaskResponse.from(taskRepository.save(task));
    }

    @Transactional
    public TaskResponse toggleTopThree(Long id) {
        User user = currentUserService.getCurrentUser();
        Task task = getOwnedTask(id, user.getId());
        if (!task.isTopThree()) {
            ensureTopThreeLimit(user.getId(), task.getTaskDate());
        }
        task.setTopThree(!task.isTopThree());
        return TaskResponse.from(taskRepository.save(task));
    }

    @Transactional
    public void deleteTask(Long id) {
        User user = currentUserService.getCurrentUser();
        Task task = getOwnedTask(id, user.getId());
        taskRepository.delete(task);
    }

    private Task getOwnedTask(Long id, Long userId) {
        return taskRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));
    }

    private void ensureTopThreeLimit(Long userId, LocalDate date) {
        long count = taskRepository.countByUserIdAndTaskDateAndTopThreeTrue(userId, date);
        if (count >= MAX_TOP_THREE) {
            throw new BadRequestException("You can only pin up to 3 top goals per day");
        }
    }

    private void applyRequest(Task task, TaskRequest request) {
        task.setTitle(request.title().trim());
        task.setCategory(request.category());
        task.setPriority(request.priority());
        task.setTaskDate(request.taskDate());
        task.setPlannedTime(request.plannedTime());
        task.setDurationMinutes(request.durationMinutes() != null ? request.durationMinutes() : 30);
        task.setNotes(request.notes() != null ? request.notes().trim() : null);
        task.setReminderEnabled(Boolean.TRUE.equals(request.reminderEnabled()));
        task.setYearlyGoalId(request.yearlyGoalId());
        task.setMonthlyGoalId(request.monthlyGoalId());
    }
}
