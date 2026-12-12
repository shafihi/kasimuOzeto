package io.github.shafihi.ventschedule.domain;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

public class AirChangesPerHourCriterionTest {

    // Test to ensure that the constructor throws an exception for negative air
    // changes per hour
    @Test
    void rejectsNegativeAirChangesPerHourCriterionTest() {
        assertThrows(IllegalArgumentException.class, () -> new AirChangesPerHourCriterion(-6.0));
    }

    // Test to ensure that the constructor throws an exception for zero air changes
    // per hour
    @Test
    void rejectsZeroAirChangesPerHourCriterionTest() {
        assertThrows(IllegalArgumentException.class, () -> new AirChangesPerHourCriterion(0.0));
    }

    // Test to ensure that the constructor does not throw an exception for positive
    // air changes per hour
    @Test
    void acceptsPositiveAirChangesPerHourCriterionTest() {
        assertDoesNotThrow(() -> new AirChangesPerHourCriterion(6.0));
    }

}
