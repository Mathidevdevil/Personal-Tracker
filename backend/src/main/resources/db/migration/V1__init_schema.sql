-- Plan Tracker initial schema (MySQL 8)

CREATE TABLE users (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    name              VARCHAR(100) NOT NULL,
    email             VARCHAR(150) NOT NULL UNIQUE,
    password_hash     VARCHAR(255) NOT NULL,
    theme_preference  ENUM('LIGHT', 'DARK') NOT NULL DEFAULT 'LIGHT',
    created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE yearly_goals (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT NOT NULL,
    title       VARCHAR(160) NOT NULL,
    description TEXT,
    category    ENUM('STUDY', 'WORK', 'HEALTH', 'PERSONAL') NOT NULL DEFAULT 'PERSONAL',
    goal_year   SMALLINT NOT NULL DEFAULT 2027,
    status      ENUM('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED') NOT NULL DEFAULT 'IN_PROGRESS',
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_yearly_goals_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_yearly_goals_user_year (user_id, goal_year)
);

CREATE TABLE monthly_goals (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT NOT NULL,
    yearly_goal_id  BIGINT NOT NULL,
    title           VARCHAR(160) NOT NULL,
    goal_year       SMALLINT NOT NULL DEFAULT 2027,
    goal_month      TINYINT NOT NULL,
    status          ENUM('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED') NOT NULL DEFAULT 'IN_PROGRESS',
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_monthly_goal_month CHECK (goal_month BETWEEN 1 AND 12),
    CONSTRAINT fk_monthly_goals_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_monthly_goals_yearly FOREIGN KEY (yearly_goal_id) REFERENCES yearly_goals(id) ON DELETE CASCADE,
    INDEX idx_monthly_goals_user_period (user_id, goal_year, goal_month)
);

CREATE TABLE recurring_rules (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id           BIGINT NOT NULL,
    title             VARCHAR(160) NOT NULL,
    category          ENUM('STUDY', 'WORK', 'HEALTH', 'PERSONAL') NOT NULL DEFAULT 'PERSONAL',
    priority          ENUM('HIGH', 'MEDIUM', 'LOW') NOT NULL DEFAULT 'MEDIUM',
    planned_time      TIME NULL,
    duration_minutes  INT NOT NULL DEFAULT 30,
    notes             TEXT,
    frequency         ENUM('DAILY', 'WEEKLY', 'MONTHLY') NOT NULL,
    days_of_week      VARCHAR(30) NULL,
    start_date        DATE NOT NULL,
    end_date          DATE NULL,
    yearly_goal_id    BIGINT NULL,
    monthly_goal_id   BIGINT NULL,
    active            BOOLEAN NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_recurring_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_recurring_yearly_goal FOREIGN KEY (yearly_goal_id) REFERENCES yearly_goals(id) ON DELETE SET NULL,
    CONSTRAINT fk_recurring_monthly_goal FOREIGN KEY (monthly_goal_id) REFERENCES monthly_goals(id) ON DELETE SET NULL,
    INDEX idx_recurring_user_active (user_id, active)
);

CREATE TABLE tasks (
    id                 BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id            BIGINT NOT NULL,
    title              VARCHAR(160) NOT NULL,
    category           ENUM('STUDY', 'WORK', 'HEALTH', 'PERSONAL') NOT NULL DEFAULT 'PERSONAL',
    priority           ENUM('HIGH', 'MEDIUM', 'LOW') NOT NULL DEFAULT 'MEDIUM',
    task_date          DATE NOT NULL,
    planned_time       TIME NULL,
    duration_minutes   INT NOT NULL DEFAULT 30,
    notes              TEXT,
    is_top_three       BOOLEAN NOT NULL DEFAULT FALSE,
    completed          BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at       DATETIME NULL,
    reminder_enabled   BOOLEAN NOT NULL DEFAULT FALSE,
    yearly_goal_id     BIGINT NULL,
    monthly_goal_id    BIGINT NULL,
    recurring_rule_id  BIGINT NULL,
    created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_tasks_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_tasks_yearly_goal FOREIGN KEY (yearly_goal_id) REFERENCES yearly_goals(id) ON DELETE SET NULL,
    CONSTRAINT fk_tasks_monthly_goal FOREIGN KEY (monthly_goal_id) REFERENCES monthly_goals(id) ON DELETE SET NULL,
    CONSTRAINT fk_tasks_recurring_rule FOREIGN KEY (recurring_rule_id) REFERENCES recurring_rules(id) ON DELETE SET NULL,
    INDEX idx_tasks_user_date (user_id, task_date),
    INDEX idx_tasks_user_goal (user_id, yearly_goal_id, monthly_goal_id)
);

CREATE TABLE habits (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT NOT NULL,
    name        VARCHAR(120) NOT NULL,
    description VARCHAR(255),
    category    ENUM('STUDY', 'WORK', 'HEALTH', 'PERSONAL') NOT NULL DEFAULT 'PERSONAL',
    color       VARCHAR(7) NOT NULL DEFAULT '#6C9A8B',
    archived    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_habits_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_habits_user_archived (user_id, archived)
);

CREATE TABLE habit_logs (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT NOT NULL,
    habit_id    BIGINT NOT NULL,
    log_date    DATE NOT NULL,
    completed   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_habit_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_habit_logs_habit FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
    UNIQUE KEY uk_habit_date (habit_id, log_date),
    INDEX idx_habit_logs_user_date (user_id, log_date)
);

CREATE TABLE night_reviews (
    id                   BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id              BIGINT NOT NULL,
    review_date          DATE NOT NULL,
    went_well            TEXT,
    didnt_go_well        TEXT,
    tomorrow_first_task  VARCHAR(255),
    created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_night_reviews_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uk_user_review_date (user_id, review_date)
);
