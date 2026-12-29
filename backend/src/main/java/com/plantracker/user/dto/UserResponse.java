package com.plantracker.user.dto;

import com.plantracker.user.ThemePreference;
import com.plantracker.user.User;

public record UserResponse(
        Long id,
        String name,
        String email,
        ThemePreference themePreference
) {
    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getThemePreference());
    }
}
