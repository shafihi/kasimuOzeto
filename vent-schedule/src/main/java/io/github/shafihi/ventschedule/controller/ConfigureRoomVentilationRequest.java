package io.github.shafihi.ventschedule.controller;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import io.github.shafihi.ventschedule.domain.AirflowBalanceMethod;
import io.github.shafihi.ventschedule.domain.AirflowReferenceSide;
import io.github.shafihi.ventschedule.domain.VentilationMode;

public record ConfigureRoomVentilationRequest(
        @NotNull VentilationMode ventilationMode,
        AirflowBalanceMethod airflowBalanceMethod,
        AirflowReferenceSide airflowReferenceSide,
        @DecimalMin("1.0") @DecimalMax("100.0") Double airflowPercentage,
        @Positive Double fixedSupplyLps,
        @Positive Double fixedExtractLps) {

    @AssertTrue(message = "The selected BOTH ventilation settings are incomplete.")
    public boolean isConfigurationValid() {
        if (ventilationMode != VentilationMode.BOTH) {
            return true;
        }
        if (airflowBalanceMethod == null) {
            return false;
        }
        return switch (airflowBalanceMethod) {
            case PERCENTAGE -> airflowReferenceSide != null && airflowPercentage != null;
            case FIXED_FLOWS -> fixedSupplyLps != null && fixedExtractLps != null;
        };
    }
}
