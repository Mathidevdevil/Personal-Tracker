package com.plantracker.review;

import com.plantracker.review.NightReviewService.ReviewRequest;
import com.plantracker.review.NightReviewService.ReviewResponse;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/reviews")
public class NightReviewController {

    private final NightReviewService service;

    public NightReviewController(NightReviewService service) {
        this.service = service;
    }

    @GetMapping
    public ReviewResponse getByDate(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.getByDate(date != null ? date : LocalDate.now());
    }

    @GetMapping("/recent")
    public List<ReviewResponse> getRecent(@RequestParam(defaultValue = "7") int limit) {
        return service.getRecent(limit);
    }

    @PutMapping("/{date}")
    public ReviewResponse upsert(
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @Valid @RequestBody ReviewRequest request) {
        return service.upsert(date, request);
    }
}
