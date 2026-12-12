package io.github.shafihi.ventschedule.domain;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

public class AirFlowPerAreaCriterionTest {

    // Test to ensure that negative air flow rate in L/s per area throws an
    // exception
    @Test
    void rejectsNegativeAirFlowRateInLpsPerAreaTest() {
        assertThrows(IllegalArgumentException.class,
                () -> new AirFlowPerAreaCriterion(-10.0));
    }

    // Test to ensure that zero air flow rate in L/s per area throws an exception
    @Test
    void rejectsZeroAirFlowRateInLpsPerAreaTest() {
        assertThrows(IllegalArgumentException.class,
                () -> new AirFlowPerAreaCriterion(0.0));
    }

    // Test to ensure that positive air flow rate in L/s per area does not throw an
    // exception
    @Test
    void acceptsPositiveAirFlowRateInLpsPerAreaTest() {
        assertDoesNotThrow(() -> new AirFlowPerAreaCriterion(10.0));
    }
}
