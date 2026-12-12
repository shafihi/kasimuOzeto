package io.github.shafihi.ventschedule.controller;

import java.util.List;

public record BuildingResponse(Long id, String name, List<FloorResponse> floors) {
}
