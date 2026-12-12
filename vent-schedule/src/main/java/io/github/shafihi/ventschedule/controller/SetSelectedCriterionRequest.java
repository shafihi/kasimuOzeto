package io.github.shafihi.ventschedule.controller;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;

public record SetSelectedCriterionRequest(@NotNull UUID criterionId) {
}
