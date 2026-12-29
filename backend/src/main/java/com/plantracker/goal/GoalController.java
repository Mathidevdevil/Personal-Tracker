package com.plantracker.goal;

import com.plantracker.goal.GoalService.MonthlyGoalRequest;
import com.plantracker.goal.GoalService.MonthlyGoalResponse;
import com.plantracker.goal.GoalService.YearlyGoalRequest;
import com.plantracker.goal.GoalService.YearlyGoalResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/goals")
public class GoalController {

    private final GoalService service;

    public GoalController(GoalService service) {
        this.service = service;
    }

    @GetMapping
    public List<YearlyGoalResponse> list(@RequestParam(defaultValue = "2027") short year) {
        return service.listGoals(year);
    }

    @PostMapping("/yearly")
    @ResponseStatus(HttpStatus.CREATED)
    public YearlyGoalResponse createYearly(@Valid @RequestBody YearlyGoalRequest request) {
        return service.createYearly(request);
    }

    @PutMapping("/yearly/{id}")
    public YearlyGoalResponse updateYearly(@PathVariable Long id, @Valid @RequestBody YearlyGoalRequest request) {
        return service.updateYearly(id, request);
    }

    @DeleteMapping("/yearly/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteYearly(@PathVariable Long id) {
        service.deleteYearly(id);
    }

    @PostMapping("/yearly/{yearlyId}/monthly")
    @ResponseStatus(HttpStatus.CREATED)
    public MonthlyGoalResponse createMonthly(
            @PathVariable Long yearlyId, @Valid @RequestBody MonthlyGoalRequest request) {
        return service.createMonthly(yearlyId, request);
    }

    @PutMapping("/monthly/{id}")
    public MonthlyGoalResponse updateMonthly(
            @PathVariable Long id, @Valid @RequestBody MonthlyGoalRequest request) {
        return service.updateMonthly(id, request);
    }

    @DeleteMapping("/monthly/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMonthly(@PathVariable Long id) {
        service.deleteMonthly(id);
    }
}
