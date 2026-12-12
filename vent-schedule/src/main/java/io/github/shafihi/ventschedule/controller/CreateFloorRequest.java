package io.github.shafihi.ventschedule.controller;

import jakarta.validation.constraints.NotBlank;

public record CreateFloorRequest(@NotBlank String name) {
}
