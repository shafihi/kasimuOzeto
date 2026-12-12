package io.github.shafihi.ventschedule.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import io.github.shafihi.ventschedule.domain.Project;

import java.util.List;

public interface ProjectRepository extends JpaRepository<Project, Long> {

    List<Project> findByArchived(boolean archived);
}
