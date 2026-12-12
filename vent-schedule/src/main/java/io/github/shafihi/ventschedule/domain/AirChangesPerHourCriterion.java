package io.github.shafihi.ventschedule.domain;

import java.util.UUID;

public record AirChangesPerHourCriterion(UUID id, double airChangesPerHour) implements VentilationCriterion {
    public AirChangesPerHourCriterion(double airChangesPerHour) {
        this(UUID.randomUUID(), airChangesPerHour);
    }

    public AirChangesPerHourCriterion {
        if (id == null) {
            throw new IllegalArgumentException("Criterion ID must not be null.");
        }
        if (airChangesPerHour <= 0) {
            throw new IllegalArgumentException("Air changes per hour must be greater than zero.");
        }
    }
}
