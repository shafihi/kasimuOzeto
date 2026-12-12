package io.github.shafihi.ventschedule.domain;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

public class VentilationCriteriaSetTest {

    // Test to ensure that an empty criteria set is rejected.
    @Test
    void rejectsEmptyCriteriaSetTest() {
        assertThrows(IllegalArgumentException.class,
                () -> new VentilationCriteriaSet(List.of(), CriteriaCombination.COMPARE));
    }

    // Test to ensure that a non-empty criteria set is accepted.
    @Test
    void acceptsNonEmptyCriteriaSetTest() {
        assertDoesNotThrow(
                () -> new VentilationCriteriaSet(List.of(new FixedFlowCriterion(10.0)), CriteriaCombination.COMPARE));
    }

    @Test
    void keepsCriteriaWhenOriginalListChangesTest() {
        List<VentilationCriterion> criteria = new ArrayList<>();
        criteria.add(new FixedFlowCriterion(10.0));
        VentilationCriteriaSet set = new VentilationCriteriaSet(criteria, CriteriaCombination.COMPARE);

        criteria.clear();

        assertEquals(1, set.criteria().size());
    }
}
