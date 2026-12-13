package io.github.shafihi.ventschedule.security;

import java.util.Collection;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import io.github.shafihi.ventschedule.domain.AppUser;

// The logged-in principal; carries the user id so controllers can scope data to the owner.
public record AuthenticatedUser(Long id, String email, String passwordHash) implements UserDetails {
    public static AuthenticatedUser from(AppUser user) {
        return new AuthenticatedUser(user.getId(), user.getEmail(), user.getPasswordHash());
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of();
    }

    @Override
    public String getPassword() {
        return passwordHash;
    }

    @Override
    public String getUsername() {
        return email;
    }
}
