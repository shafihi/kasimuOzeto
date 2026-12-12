package io.github.shafihi.ventschedule.controller;

import jakarta.validation.constraints.NotBlank;

public record CreateBuildingRequest(@NotBlank String name) {
}
