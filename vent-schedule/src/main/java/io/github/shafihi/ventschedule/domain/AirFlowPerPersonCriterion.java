package io.github.shafihi.ventschedule.domain;

import java.util.UUID;

public record AirFlowPerPersonCriterion(UUID id, double rateLpsPerPerson) implements VentilationCriterion {
    public AirFlowPerPersonCriterion(double rateLpsPerPerson) {
        this(UUID.randomUUID(), rateLpsPerPerson);
    }

    public AirFlowPerPersonCriterion {
        if (id == null) {
            throw new IllegalArgumentException("Criterion ID must not be null.");
        }
        if (rateLpsPerPerson <= 0) {
            throw new IllegalArgumentException("Air flow per person must be positive");
        }
    }
}
