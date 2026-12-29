package com.plantracker.user.dto;

import com.plantracker.user.ThemePreference;
import jakarta.validation.constraints.NotNull;

public record UpdatePreferencesRequest(
        @NotNull(message = "Theme preference is required")
        ThemePreference themePreference
) {}
