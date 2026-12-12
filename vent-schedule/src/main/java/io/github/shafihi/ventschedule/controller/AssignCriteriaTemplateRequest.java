package io.github.shafihi.ventschedule.controller;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record AssignCriteriaTemplateRequest(
        @NotNull @Positive Long criteriaTemplateId) {
}
