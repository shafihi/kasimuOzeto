package io.github.shafihi.ventschedule.controller;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import io.github.shafihi.ventschedule.domain.CriteriaCombination;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaSet;

public record CreateCriteriaTemplateRequest(
        @NotBlank String name,
        @NotNull CriteriaCombination combination,
        @NotEmpty List<@Valid VentilationCriterionRequest> criteria) {

    public VentilationCriteriaSet criteriaSet() {
        return new VentilationCriteriaSet(
                criteria.stream().map(VentilationCriterionRequest::toDomain).toList(),
                combination);
    }
}
