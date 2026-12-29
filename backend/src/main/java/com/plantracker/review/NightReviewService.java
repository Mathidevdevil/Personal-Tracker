package com.plantracker.review;

import com.plantracker.user.CurrentUserService;
import com.plantracker.user.User;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NightReviewService {

    public record ReviewRequest(
            @Size(max = 2000, message = "Maximum 2000 characters")
            String wentWell,

            @Size(max = 2000, message = "Maximum 2000 characters")
            String didntGoWell,

            @Size(max = 255, message = "Maximum 255 characters")
            String tomorrowFirstTask
    ) {}

    public record ReviewResponse(
            Long id,
            LocalDate reviewDate,
            String wentWell,
            String didntGoWell,
            String tomorrowFirstTask,
            Instant updatedAt
    ) {
        static ReviewResponse from(NightReview r) {
            return new ReviewResponse(
                    r.getId(),
                    r.getReviewDate(),
                    r.getWentWell(),
                    r.getDidntGoWell(),
                    r.getTomorrowFirstTask(),
                    r.getUpdatedAt()
            );
        }
    }

    private final NightReviewRepository repository;
    private final CurrentUserService currentUserService;

    public NightReviewService(NightReviewRepository repository, CurrentUserService currentUserService) {
        this.repository = repository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public ReviewResponse getByDate(LocalDate date) {
        User user = currentUserService.getCurrentUser();
        return repository.findByUserIdAndReviewDate(user.getId(), date)
                .map(ReviewResponse::from)
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> getRecent(int limit) {
        User user = currentUserService.getCurrentUser();
        return repository.findByUserIdOrderByReviewDateDesc(user.getId())
                .stream()
                .limit(Math.max(1, Math.min(limit, 30)))
                .map(ReviewResponse::from)
                .toList();
    }

    @Transactional
    public ReviewResponse upsert(LocalDate date, ReviewRequest request) {
        User user = currentUserService.getCurrentUser();
        NightReview review = repository.findByUserIdAndReviewDate(user.getId(), date)
                .orElseGet(() -> {
                    NightReview nr = new NightReview();
                    nr.setUser(user);
                    nr.setReviewDate(date);
                    return nr;
                });
        review.setWentWell(request.wentWell() != null ? request.wentWell().trim() : "");
        review.setDidntGoWell(request.didntGoWell() != null ? request.didntGoWell().trim() : "");
        review.setTomorrowFirstTask(request.tomorrowFirstTask() != null ? request.tomorrowFirstTask().trim() : "");
        return ReviewResponse.from(repository.save(review));
    }
}
