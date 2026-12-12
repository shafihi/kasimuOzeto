package io.github.shafihi.ventschedule.domain;

import java.util.List;

public record VentilationCriteriaSet(List<VentilationCriterion> criteria, CriteriaCombination combination) {
    public VentilationCriteriaSet {
        criteria = List.copyOf(criteria);
        if (criteria.isEmpty()) {
            throw new IllegalArgumentException("Criteria set cannot be empty");
        }
    }
}
