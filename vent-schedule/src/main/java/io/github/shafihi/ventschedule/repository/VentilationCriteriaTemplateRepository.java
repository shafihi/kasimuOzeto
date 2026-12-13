package io.github.shafihi.ventschedule.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import io.github.shafihi.ventschedule.domain.VentilationCriteriaTemplate;

public interface VentilationCriteriaTemplateRepository
        extends JpaRepository<VentilationCriteriaTemplate, Long> {

    @Override
    @EntityGraph(attributePaths = "criteria")
    Optional<VentilationCriteriaTemplate> findById(Long id);

    @EntityGraph(attributePaths = "criteria")
    List<VentilationCriteriaTemplate> findByOwnerId(Long ownerId);

    boolean existsByIdAndOwnerId(Long id, Long ownerId);
}
