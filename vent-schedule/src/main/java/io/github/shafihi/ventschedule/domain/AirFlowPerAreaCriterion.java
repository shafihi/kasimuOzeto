package io.github.shafihi.ventschedule.domain;

import java.util.UUID;

public record AirFlowPerAreaCriterion(UUID id, double airFlowRateInLpsPerArea) implements VentilationCriterion {
    public AirFlowPerAreaCriterion(double airFlowRateInLpsPerArea) {
        this(UUID.randomUUID(), airFlowRateInLpsPerArea);
    }

    public AirFlowPerAreaCriterion {
        if (id == null) {
            throw new IllegalArgumentException("Criterion ID must not be null.");
        }
        if (airFlowRateInLpsPerArea <= 0) {
            throw new IllegalArgumentException(
                    "Air flow rate in L/s per area must be greater than zero.");
        }
    }

}
