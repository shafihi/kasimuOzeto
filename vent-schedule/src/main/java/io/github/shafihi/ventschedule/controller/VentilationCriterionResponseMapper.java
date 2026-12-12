package io.github.shafihi.ventschedule.controller;

import io.github.shafihi.ventschedule.domain.AirChangesPerHourCriterion;
import io.github.shafihi.ventschedule.domain.AirFlowPerAreaCriterion;
import io.github.shafihi.ventschedule.domain.AirFlowPerPersonCriterion;
import io.github.shafihi.ventschedule.domain.FixedFlowCriterion;
import io.github.shafihi.ventschedule.domain.VentilationCriterion;

final class VentilationCriterionResponseMapper {

    private VentilationCriterionResponseMapper() {
    }

    static CriteriaTemplateResponse.CriterionResponse toResponse(VentilationCriterion criterion) {
        if (criterion instanceof AirChangesPerHourCriterion c) {
            return new CriteriaTemplateResponse.CriterionResponse(
                    c.id(), VentilationCriterionType.AIR_CHANGES_PER_HOUR, c.airChangesPerHour());
        }
        if (criterion instanceof AirFlowPerAreaCriterion c) {
            return new CriteriaTemplateResponse.CriterionResponse(
                    c.id(), VentilationCriterionType.AIR_FLOW_PER_AREA, c.airFlowRateInLpsPerArea());
        }
        if (criterion instanceof AirFlowPerPersonCriterion c) {
            return new CriteriaTemplateResponse.CriterionResponse(
                    c.id(), VentilationCriterionType.AIR_FLOW_PER_PERSON, c.rateLpsPerPerson());
        }
        if (criterion instanceof FixedFlowCriterion c) {
            return new CriteriaTemplateResponse.CriterionResponse(
                    c.id(), VentilationCriterionType.FIXED_FLOW, c.flowRateLps());
        }
        throw new IllegalStateException(
                "Unsupported ventilation criterion type: " + criterion.getClass().getName());
    }
}
