package io.github.shafihi.ventschedule.domain;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

public class FixedFlowCriterionTest {

    // Test to ensure that negative fixed flow rate throws an exception
    @Test
    void rejectsNegativeFlowRateTest() {
        assertThrows(IllegalArgumentException.class,
                () -> new FixedFlowCriterion(-10.0));
    }

    // Test to ensure that zero fixed flow rate throws an exception
    @Test
    void rejectsZeroFlowRateTest() {
        assertThrows(IllegalArgumentException.class,
                () -> new FixedFlowCriterion(0.0));
    }

    // Test to ensure that positive fixed flow rate does not throw an exception
    @Test
    void acceptsPositiveFixedFlowRateTest() {
        assertDoesNotThrow(() -> new FixedFlowCriterion(10.0));
    }
}
