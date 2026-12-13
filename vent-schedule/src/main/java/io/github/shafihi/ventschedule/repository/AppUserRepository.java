package io.github.shafihi.ventschedule.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import io.github.shafihi.ventschedule.domain.AppUser;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {
    Optional<AppUser> findByEmail(String email);
}
