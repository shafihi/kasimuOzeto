package io.github.shafihi.ventschedule.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import io.github.shafihi.ventschedule.domain.Room;

public interface RoomRepository extends JpaRepository<Room, Long> {

    List<Room> findByCriteriaTemplateId(Long templateId);
}
