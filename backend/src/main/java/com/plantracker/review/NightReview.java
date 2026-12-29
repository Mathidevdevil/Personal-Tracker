package com.plantracker.review;

import com.plantracker.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "night_reviews", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "review_date"}))
public class NightReview {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "review_date", nullable = false)
    private LocalDate reviewDate;

    @Column(name = "went_well", columnDefinition = "TEXT")
    private String wentWell;

    @Column(name = "didnt_go_well", columnDefinition = "TEXT")
    private String didntGoWell;

    @Column(name = "tomorrow_first_task", length = 255)
    private String tomorrowFirstTask;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public LocalDate getReviewDate() { return reviewDate; }
    public void setReviewDate(LocalDate reviewDate) { this.reviewDate = reviewDate; }
    public String getWentWell() { return wentWell; }
    public void setWentWell(String wentWell) { this.wentWell = wentWell; }
    public String getDidntGoWell() { return didntGoWell; }
    public void setDidntGoWell(String didntGoWell) { this.didntGoWell = didntGoWell; }
    public String getTomorrowFirstTask() { return tomorrowFirstTask; }
    public void setTomorrowFirstTask(String tomorrowFirstTask) { this.tomorrowFirstTask = tomorrowFirstTask; }
    public Instant getUpdatedAt() { return updatedAt; }
}
