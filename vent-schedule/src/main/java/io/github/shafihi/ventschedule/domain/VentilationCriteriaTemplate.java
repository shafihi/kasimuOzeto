// Represents a reusable named set of ventilation criteria.
package io.github.shafihi.ventschedule.domain;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "criteria_templates")
public class VentilationCriteriaTemplate {
    // The database-generated identity for this template.
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // The user who owns this record; only they can see or change it.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private AppUser owner;

    // Stores the user-defined template name.
    @Column(nullable = false)
    private String name;

    // Stores how the template's criteria are combined.
    @Enumerated(EnumType.STRING)
    @Column(name = "combination", nullable = false)
    private CriteriaCombination combination;

    // Stores the ordered criteria as normalized rows in the criteria table.
    @ElementCollection
    @CollectionTable(
            name = "criteria_template_criteria",
            joinColumns = @JoinColumn(name = "template_id"))
    @OrderColumn(name = "position")
    private List<PersistedVentilationCriterion> criteria = new ArrayList<>();

    // Caches the immutable calculation model reconstructed from persisted rows.
    @Transient
    private VentilationCriteriaSet criteriaSetCache;

    public AppUser getOwner() {
        return owner;
    }

    public void setOwner(AppUser owner) {
        this.owner = owner;
    }

    // Allows JPA to create template instances when loading them.
    protected VentilationCriteriaTemplate() {
    }

    // Creates a named template from a validated criteria set.
    public VentilationCriteriaTemplate(String name, VentilationCriteriaSet criteriaSet) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Template name must not be blank.");
        }

        if (criteriaSet == null) {
            throw new IllegalArgumentException("Criteria set must not be null.");
        }

        this.name = name;
        this.combination = criteriaSet.combination();
        this.criteriaSetCache = criteriaSet;
        for (VentilationCriterion criterion : criteriaSet.criteria()) {
            this.criteria.add(PersistedVentilationCriterion.fromDomain(criterion));
        }
    }

    // Returns the database-generated template ID.
    public Long getId() {
        return id;
    }

    // Renames this template.
    public void rename(String newName) {
        if (newName == null || newName.isBlank()) {
            throw new IllegalArgumentException("Template name must not be blank.");
        }
        this.name = newName;
    }

    // Replaces the combination and all criteria; the new criteria get new identities.
    public void replaceCriteriaSet(VentilationCriteriaSet criteriaSet) {
        if (criteriaSet == null) {
            throw new IllegalArgumentException("Criteria set must not be null.");
        }
        this.combination = criteriaSet.combination();
        this.criteria.clear();
        for (VentilationCriterion criterion : criteriaSet.criteria()) {
            this.criteria.add(PersistedVentilationCriterion.fromDomain(criterion));
        }
        this.criteriaSetCache = criteriaSet;
    }

    // Returns the template name.
    public String name() {
        return name;
    }

    // Rebuilds the calculation-facing criteria set from its stored rows.
    public VentilationCriteriaSet criteriaSet() {
        if (criteriaSetCache == null) {
            criteriaSetCache = new VentilationCriteriaSet(
                    criteria.stream()
                            .map(PersistedVentilationCriterion::toDomain)
                            .toList(),
                    combination);
        }
        return criteriaSetCache;
    }
}
