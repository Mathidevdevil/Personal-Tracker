package com.plantracker.user;

import com.plantracker.user.dto.UpdatePreferencesRequest;
import com.plantracker.user.dto.UserResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final CurrentUserService currentUserService;
    private final UserRepository userRepository;

    public UserController(CurrentUserService currentUserService, UserRepository userRepository) {
        this.currentUserService = currentUserService;
        this.userRepository = userRepository;
    }

    @GetMapping("/me")
    public UserResponse me() {
        return UserResponse.from(currentUserService.getCurrentUser());
    }

    @PatchMapping("/me/preferences")
    public UserResponse updatePreferences(@Valid @RequestBody UpdatePreferencesRequest request) {
        User user = currentUserService.getCurrentUser();
        user.setThemePreference(request.themePreference());
        return UserResponse.from(userRepository.save(user));
    }
}
