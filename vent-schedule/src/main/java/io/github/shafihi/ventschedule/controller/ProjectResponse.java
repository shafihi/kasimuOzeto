package io.github.shafihi.ventschedule.controller;

import java.util.List;

public record ProjectResponse(Long id, String name, List<BuildingResponse> buildings) {
}
