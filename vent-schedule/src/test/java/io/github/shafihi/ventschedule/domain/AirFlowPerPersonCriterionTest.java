package io.github.shafihi.ventschedule.domain;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

public class AirFlowPerPersonCriterionTest {

    // Test that the constructor throws an exception when a negative air flow per
    // person is provided
    @Test
    void rejectNegativeAirFlowPerPerson() {
        assertThrows(IllegalArgumentException.class, () -> new AirFlowPerPersonCriterion(-1));
    }

    // Test that the constructor throws an exception when zero air flow per person
    // is provided
    @Test
    void rejectZeroAirFlowPerPerson() {
        assertThrows(IllegalArgumentException.class, () -> new AirFlowPerPersonCriterion(0));
    }

    // Test that the constructor does not throw an exception when a positive air
    // flow per person is provided
    @Test
    void acceptPositiveAirFlowPerPerson() {
        assertDoesNotThrow(() -> new AirFlowPerPersonCriterion(1));
    }
}
