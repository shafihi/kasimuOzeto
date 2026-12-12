package io.github.shafihi.ventschedule.domain;

import java.util.UUID;

public record FixedFlowCriterion(UUID id, double flowRateLps) implements VentilationCriterion {
    public FixedFlowCriterion(double flowRateLps) {
        this(UUID.randomUUID(), flowRateLps);
    }

    public FixedFlowCriterion {
        if (id == null) {
            throw new IllegalArgumentException("Criterion ID must not be null.");
        }
        if (flowRateLps <= 0) {
            throw new IllegalArgumentException("Fixed flow rate must be greater than zero.");
        }
    }
}
