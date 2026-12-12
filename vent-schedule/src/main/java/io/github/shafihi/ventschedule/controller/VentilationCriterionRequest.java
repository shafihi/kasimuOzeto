package io.github.shafihi.ventschedule.controller;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import io.github.shafihi.ventschedule.domain.AirChangesPerHourCriterion;
import io.github.shafihi.ventschedule.domain.AirFlowPerAreaCriterion;
import io.github.shafihi.ventschedule.domain.AirFlowPerPersonCriterion;
import io.github.shafihi.ventschedule.domain.FixedFlowCriterion;
import io.github.shafihi.ventschedule.domain.VentilationCriterion;

public record VentilationCriterionRequest(
        @NotNull VentilationCriterionType type,
        @Positive double value) {

    public VentilationCriterion toDomain() {
        return switch (type) {
            case AIR_CHANGES_PER_HOUR -> new AirChangesPerHourCriterion(value);
            case AIR_FLOW_PER_AREA -> new AirFlowPerAreaCriterion(value);
            case AIR_FLOW_PER_PERSON -> new AirFlowPerPersonCriterion(value);
            case FIXED_FLOW -> new FixedFlowCriterion(value);
        };
    }
}
