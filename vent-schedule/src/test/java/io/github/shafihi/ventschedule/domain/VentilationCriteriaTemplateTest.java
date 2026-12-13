package io.github.shafihi.ventschedule.domain;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;

import org.junit.jupiter.api.Test;

public class VentilationCriteriaTemplateTest {

    @Test
    void rejectsWhitespaceOnlyTemplateNameTest() {
        VentilationCriteriaSet criteriaSet = new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(10.0)),
                CriteriaCombination.COMPARE);

        assertThrows(IllegalArgumentException.class,
                () -> new VentilationCriteriaTemplate("   ", criteriaSet));
    }

    // Test to ensure that a null template name is rejected.
    @Test
    void rejectsNullTemplateNameTest() {
        VentilationCriteriaSet criteriaSet = new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(10.0)),
                CriteriaCombination.COMPARE);

        assertThrows(IllegalArgumentException.class,
                () -> new VentilationCriteriaTemplate(null, criteriaSet));
    }

    // Test to ensure a valid criteria name is accepted.
    @Test
    void acceptsValidTemplateNameTest() {
        VentilationCriteriaSet criteriaSet = new VentilationCriteriaSet(List.of(new FixedFlowCriterion(6.0)),
                CriteriaCombination.COMPARE);
        assertDoesNotThrow(() -> new VentilationCriteriaTemplate("Bathroom criteria", criteriaSet));
    }

    // Test to ensure that a null Criteria is rejected.
    @Test
    void rejectsNullCriteriaSetTest() {
        assertThrows(IllegalArgumentException.class,
                () -> new VentilationCriteriaTemplate("Bathroom", null));
    }

    @Test
    void replacingTheCriteriaSetChangesTheEffectiveCriteriaTest() {
        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate("Bathroom",
                new VentilationCriteriaSet(List.of(new FixedFlowCriterion(6.0)), CriteriaCombination.SUM));
        VentilationCriteriaSet replacement = new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(10.0), new AirChangesPerHourCriterion(4.0)),
                CriteriaCombination.COMPARE);

        template.replaceCriteriaSet(replacement);

        org.junit.jupiter.api.Assertions.assertEquals(CriteriaCombination.COMPARE, template.criteriaSet().combination());
        org.junit.jupiter.api.Assertions.assertEquals(2, template.criteriaSet().criteria().size());
    }

    @Test
    void rejectsReplacingWithANullCriteriaSetTest() {
        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate("Bathroom",
                new VentilationCriteriaSet(List.of(new FixedFlowCriterion(6.0)), CriteriaCombination.SUM));

        assertThrows(IllegalArgumentException.class, () -> template.replaceCriteriaSet(null));
    }
}
