package io.github.shafihi.ventschedule.controller;

import java.util.List;

import io.github.shafihi.ventschedule.domain.VentilationSystem;

public record VentilationSystemResponse(
        Long id, String name, List<Long> roomIds, List<Long> floorIds, List<Long> buildingIds) {
    public static VentilationSystemResponse from(VentilationSystem system) {
        return new VentilationSystemResponse(
                system.getId(),
                system.getName(),
                system.getRooms().stream().map(room -> room.getId()).toList(),
                system.getFloors().stream().map(floor -> floor.getId()).toList(),
                system.getBuildings().stream().map(building -> building.getId()).toList());
    }
}
