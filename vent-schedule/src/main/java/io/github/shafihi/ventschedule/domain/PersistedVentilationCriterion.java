// Stores one ventilation criterion as a normalized template row.
package io.github.shafihi.ventschedule.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

import java.util.UUID;

@Embeddable
public class PersistedVentilationCriterion {
    // Preserves the domain criterion identity across persistence.
    @Column(name = "criterion_id", nullable = false)
    private UUID criterionId;

    // Stores the criterion type using the database's constrained values.
    @Enumerated(EnumType.STRING)
    @Column(name = "criterion_type", nullable = false)
    private CriterionType type;

    // Stores the numeric rate used by the criterion.
    @Column(name = "criterion_value", nullable = false)
    private double value;

    // Allows JPA to create criterion rows when loading them.
    protected PersistedVentilationCriterion() {
    }

    private PersistedVentilationCriterion(UUID criterionId, CriterionType type, double value) {
        this.criterionId = criterionId;
        this.type = type;
        this.value = value;
    }

    // Converts a calculation criterion into its persisted type and value.
    static PersistedVentilationCriterion fromDomain(VentilationCriterion criterion) {
        if (criterion instanceof AirChangesPerHourCriterion c) {
            return new PersistedVentilationCriterion(
                    c.id(), CriterionType.AIR_CHANGES_PER_HOUR, c.airChangesPerHour());
        }
        if (criterion instanceof AirFlowPerAreaCriterion c) {
            return new PersistedVentilationCriterion(
                    c.id(), CriterionType.AIR_FLOW_PER_AREA, c.airFlowRateInLpsPerArea());
        }
        if (criterion instanceof AirFlowPerPersonCriterion c) {
            return new PersistedVentilationCriterion(
                    c.id(), CriterionType.AIR_FLOW_PER_PERSON, c.rateLpsPerPerson());
        }
        if (criterion instanceof FixedFlowCriterion c) {
            return new PersistedVentilationCriterion(
                    c.id(), CriterionType.FIXED_FLOW, c.flowRateLps());
        }

        throw new IllegalArgumentException(
                "Unsupported ventilation criterion type: " + criterion.getClass().getName());
    }

    // Recreates the plain-Java criterion used by the calculation engine.
    VentilationCriterion toDomain() {
        return switch (type) {
            case AIR_CHANGES_PER_HOUR -> new AirChangesPerHourCriterion(criterionId, value);
            case AIR_FLOW_PER_AREA -> new AirFlowPerAreaCriterion(criterionId, value);
            case AIR_FLOW_PER_PERSON -> new AirFlowPerPersonCriterion(criterionId, value);
            case FIXED_FLOW -> new FixedFlowCriterion(criterionId, value);
        };
    }

    private enum CriterionType {
        AIR_CHANGES_PER_HOUR,
        AIR_FLOW_PER_AREA,
        AIR_FLOW_PER_PERSON,
        FIXED_FLOW
    }
}
