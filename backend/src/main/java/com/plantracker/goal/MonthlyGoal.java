package com.plantracker.goal;

import com.plantracker.user.User;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "monthly_goals")
public class MonthlyGoal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "yearly_goal_id", nullable = false)
    private YearlyGoal yearlyGoal;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(name = "goal_year", nullable = false)
    private Short year = 2027;

    @Column(name = "goal_month", nullable = false)
    private Byte month;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private GoalStatus status = GoalStatus.IN_PROGRESS;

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
    public YearlyGoal getYearlyGoal() { return yearlyGoal; }
    public void setYearlyGoal(YearlyGoal yearlyGoal) { this.yearlyGoal = yearlyGoal; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public Short getYear() { return year; }
    public void setYear(Short year) { this.year = year; }
    public Byte getMonth() { return month; }
    public void setMonth(Byte month) { this.month = month; }
    public GoalStatus getStatus() { return status; }
    public void setStatus(GoalStatus status) { this.status = status; }
}
