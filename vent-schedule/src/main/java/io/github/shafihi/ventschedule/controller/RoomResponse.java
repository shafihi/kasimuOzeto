package io.github.shafihi.ventschedule.controller;

import java.util.List;

import io.github.shafihi.ventschedule.domain.AirflowBalanceMethod;
import io.github.shafihi.ventschedule.domain.AirflowReferenceSide;
import io.github.shafihi.ventschedule.domain.CriteriaCombination;
import io.github.shafihi.ventschedule.domain.VentilationMode;

public record RoomResponse(
        Long id,
        String name,
        Double areaM2,
        Double heightM,
        double volumeM3,
        boolean volumeOverridden,
        CriteriaTemplateSummary criteriaTemplate,
        CriteriaOverrideSummary criteriaOverride,
        VentilationConfiguration ventilationConfiguration,
        Integer numberOfPeople,
        CriteriaOverrideSummary effectiveCriteria,
        java.util.UUID selectedCriterionId) {

    public record CriteriaTemplateSummary(Long id, String name) {
    }

    public record CriteriaOverrideSummary(
            CriteriaCombination combination,
            List<CriteriaTemplateResponse.CriterionResponse> criteria) {
    }

    public record VentilationConfiguration(
            VentilationMode ventilationMode,
            AirflowBalanceMethod airflowBalanceMethod,
            AirflowReferenceSide airflowReferenceSide,
            Double airflowPercentage,
            Double fixedSupplyLps,
            Double fixedExtractLps) {
    }
}
