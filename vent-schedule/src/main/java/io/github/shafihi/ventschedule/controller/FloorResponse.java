package io.github.shafihi.ventschedule.controller;

import java.util.List;

public record FloorResponse(Long id, String name, List<RoomResponse> rooms) {
}
