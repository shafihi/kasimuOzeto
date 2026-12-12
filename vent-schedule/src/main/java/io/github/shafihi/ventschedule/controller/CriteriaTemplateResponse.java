package io.github.shafihi.ventschedule.controller;

import java.util.List;
import java.util.UUID;

import io.github.shafihi.ventschedule.domain.CriteriaCombination;

public record CriteriaTemplateResponse(
        Long id,
        String name,
        CriteriaCombination combination,
        List<CriterionResponse> criteria) {

    public record CriterionResponse(UUID id, VentilationCriterionType type, double value) {
    }
}
