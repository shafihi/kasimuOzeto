// Represents a room stored beneath a Floor.
package io.github.shafihi.ventschedule.domain;

import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "rooms")
public class Room {
    // The database-generated identity for this Room.
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Stores the room name.
    @Column(nullable = false)
    private String name;

    // Stores the room area in square metres.
    @Column(name = "area_m2")
    private Double areaM2;

    // Stores the room height in metres.
    @Column(name = "height_m")
    private Double heightM;

    // Stores an optional explicit volume; null means volume is derived.
    @Column(name = "explicit_volume_m3")
    private Double explicitVolumeM3;

    // Stores the reusable template assigned to this Room.
    @ManyToOne(fetch = FetchType.LAZY, cascade = CascadeType.PERSIST)
    @JoinColumn(name = "criteria_template_id")
    private VentilationCriteriaTemplate criteriaTemplate;

    // Stores how the room-specific criteria are combined.
    @Enumerated(EnumType.STRING)
    @Column(name = "criteria_override_combination")
    private CriteriaCombination criteriaSetOverrideCombination;

    // Stores the ordered room-specific criteria rows.
    @ElementCollection
    @CollectionTable(
            name = "room_criteria_override_criteria",
            joinColumns = @JoinColumn(name = "room_id"))
    @OrderColumn(name = "position")
    private List<PersistedVentilationCriterion> criteriaSetOverrideCriteria =
            new ArrayList<>();

    // Caches the calculation-facing override reconstructed from persisted rows.
    @Transient
    private VentilationCriteriaSet criteriaSetOverride;

    // Stores the selected criterion for a COMPARE criteria set.
    @Column(name = "selected_criterion_id")
    private UUID selectedCriterionId;

    // Stores how the Room supplies or extracts ventilation.
    @Enumerated(EnumType.STRING)
    @Column(name = "ventilation_mode")
    private VentilationMode ventilationMode;

    // Stores how a BOTH room's supply and extract flows are configured.
    @Enumerated(EnumType.STRING)
    @Column(name = "airflow_balance_method")
    private AirflowBalanceMethod airflowBalanceMethod;

    // Stores which airflow is the reference for a BOTH Room.
    @Enumerated(EnumType.STRING)
    @Column(name = "airflow_reference_side")
    private AirflowReferenceSide airflowReferenceSide;

    // Stores an optional percentage for the opposing airflow.
    @Column(name = "airflow_percentage")
    private Double airflowPercentage;

    // Stores an optional fixed supply airflow in litres per second.
    @Column(name = "fixed_supply_lps")
    private Double fixedSupplyLps;

    // Stores an optional fixed extract airflow in litres per second.
    @Column(name = "fixed_extract_lps")
    private Double fixedExtractLps;

    // Stores the number of people, or null if occupancy is not specified.
    @Column(name = "number_of_people")
    private Integer numberOfPeople;

    // Stores the Floor that owns this Room.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "floor_id", nullable = false)
    private Floor floor;

    // Allows JPA to create Room instances when loading them from the database.
    protected Room() {
    }

    // Creates a room with a name and validated dimensions.
    public Room(String name, double areaM2, double heightM) {
        this(name, areaM2, heightM, null);
    }

    public Room(String name, Double areaM2, Double heightM, Double volumeM3) {
        updateDetails(name, areaM2, heightM, volumeM3);
    }

    public void updateDetails(String name, Double areaM2, Double heightM, Double volumeM3) {
        validateDetails(name, areaM2, heightM, volumeM3);
        this.name = name;
        this.areaM2 = areaM2;
        this.heightM = heightM;
        this.explicitVolumeM3 = volumeM3;
    }

    private void validateDetails(String name, Double areaM2, Double heightM, Double volumeM3) {
        validateName(name);
        if (areaM2 != null && (!Double.isFinite(areaM2) || areaM2 <= 0)) {
            throw new IllegalArgumentException("Room area must be greater than zero.");
        }
        if (heightM != null && (!Double.isFinite(heightM) || heightM <= 0)) {
            throw new IllegalArgumentException("Room height must be greater than zero.");
        }
        if (volumeM3 != null && (!Double.isFinite(volumeM3) || volumeM3 <= 0)) {
            throw new IllegalArgumentException("Room volume must be greater than zero.");
        }
        if (volumeM3 == null && (areaM2 == null || heightM == null)) {
            throw new IllegalArgumentException("Provide a manual volume or both area and height.");
        }
    }

    // Returns the database-generated Room ID.
    public Long getId() {
        return id;
    }

    // Validates a room name.
    private void validateName(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Room name must not be blank.");
        }
    }

    // Returns the room name.
    public String getName() {
        return name;
    }

    // Sets the owning Floor for this Room.
    void setFloor(Floor floor) {
        this.floor = floor;
    }

    // Returns the room area in square metres.
    public Double getAreaM2() {
        return areaM2;
    }

    // Returns the room height in metres.
    public Double getHeightM() {
        return heightM;
    }

    // Sets the room occupancy; it must be at least one.
    public void setNumberOfPeople(int numberOfPeople) {
        if (numberOfPeople <= 0) {
            throw new IllegalArgumentException("Number of people must be greater than zero.");
        }
        this.numberOfPeople = numberOfPeople;
    }

    // Returns the room occupancy, or null if it is not specified.
    public Integer getNumberOfPeople() {
        return numberOfPeople;
    }

    // Sets an explicit room volume, overriding the area-and-height calculation.
    public void setVolumeM3(double volumeM3) {
        if (!Double.isFinite(volumeM3) || volumeM3 <= 0) {
            throw new IllegalArgumentException("Room volume must be greater than zero.");
        }
        this.explicitVolumeM3 = volumeM3;
    }

    // Returns true when volume is set explicitly rather than derived.
    public boolean isVolumeOverridden() {
        return explicitVolumeM3 != null;
    }

    // Removes any explicit volume so it is derived from area and height again.
    public void clearVolumeOverride() {
        if (areaM2 == null || heightM == null) {
            throw new IllegalStateException("Area and height are required for calculated volume.");
        }
        this.explicitVolumeM3 = null;
    }

    // Returns the explicit room volume if set, otherwise derives volume from area
    // and height.
    public double getVolumeM3() {
        if (explicitVolumeM3 != null) {
            return explicitVolumeM3;
        }
        return areaM2 * heightM;
    }

    // Assigns a reusable criteria template to this Room.
    public void setCriteriaTemplate(VentilationCriteriaTemplate criteriaTemplate) {
        if (criteriaTemplate == null) {
            throw new IllegalArgumentException("Criteria template must not be null.");
        }
        this.criteriaTemplate = criteriaTemplate;
        this.selectedCriterionId = null;
    }

    // Removes the assigned criteria template and any criterion chosen from it.
    public void clearCriteriaTemplate() {
        this.criteriaTemplate = null;
        this.selectedCriterionId = null;
    }

    // Returns the criteria template assigned to this Room, or null if none is
    // assigned.
    public VentilationCriteriaTemplate getCriteriaTemplate() {
        return criteriaTemplate;
    }

    // Sets room-specific criteria that override the assigned reusable template.
    public void setCriteriaSetOverride(VentilationCriteriaSet criteriaSetOverride) {
        if (criteriaSetOverride == null) {
            throw new IllegalArgumentException("Criteria-set override must not be null.");
        }
        this.criteriaSetOverride = criteriaSetOverride;
        this.selectedCriterionId = null;
        this.criteriaSetOverrideCombination = criteriaSetOverride.combination();
        this.criteriaSetOverrideCriteria.clear();

        for (VentilationCriterion criterion : criteriaSetOverride.criteria()) {
            this.criteriaSetOverrideCriteria.add(
                    PersistedVentilationCriterion.fromDomain(criterion));
        }
    }

    public void clearCriteriaSetOverride() {
        this.criteriaSetOverride = null;
        this.criteriaSetOverrideCombination = null;
        this.criteriaSetOverrideCriteria.clear();
        this.selectedCriterionId = null;
    }

    // Returns the room override, rebuilding it from persisted rows when needed.
    public VentilationCriteriaSet getCriteriaSetOverride() {
        if (criteriaSetOverride == null && criteriaSetOverrideCombination != null) {
            criteriaSetOverride = new VentilationCriteriaSet(
                    criteriaSetOverrideCriteria.stream()
                            .map(PersistedVentilationCriterion::toDomain)
                            .toList(),
                    criteriaSetOverrideCombination);
        }
        return criteriaSetOverride;
    }

    // Returns the room override when present, otherwise the assigned template
    // criteria.
    public VentilationCriteriaSet getEffectiveCriteriaSet() {
        VentilationCriteriaSet override = getCriteriaSetOverride();
        if (override != null) {
            return override;
        }

        if (criteriaTemplate != null) {
            return criteriaTemplate.criteriaSet();
        }

        return null;
    }

    // Selects a criterion for this Room's effective COMPARE criteria set.
    public void setSelectedCriterionId(UUID selectedCriterionId) {
        if (selectedCriterionId == null) {
            throw new IllegalArgumentException("Selected criterion ID must not be null.");
        }
        this.selectedCriterionId = selectedCriterionId;
    }

    // Forgets the chosen criterion, e.g. when the criteria it came from were replaced.
    public void clearSelectedCriterion() {
        this.selectedCriterionId = null;
    }

    // Returns the selected criterion ID, or null if no criterion is selected.
    public UUID getSelectedCriterionId() {
        return selectedCriterionId;
    }

    public void configureVentilation(VentilationMode mode, AirflowBalanceMethod method,
            AirflowReferenceSide referenceSide, Double percentage, Double supplyLps, Double extractLps) {
        if (mode == null) {
            throw new IllegalArgumentException("Ventilation mode must not be null.");
        }
        if (mode == VentilationMode.BOTH && method == null) {
            throw new IllegalArgumentException("A balance method is required for supply and extract.");
        }
        if (mode == VentilationMode.BOTH && method == AirflowBalanceMethod.PERCENTAGE
                && (referenceSide == null || percentage == null || !Double.isFinite(percentage)
                    || percentage < 1 || percentage > 100)) {
            throw new IllegalArgumentException("A reference side and percentage from 1 to 100 are required.");
        }
        if (mode == VentilationMode.BOTH && method == AirflowBalanceMethod.FIXED_FLOWS
                && (supplyLps == null || extractLps == null
                    || !Double.isFinite(supplyLps) || supplyLps <= 0
                    || !Double.isFinite(extractLps) || extractLps <= 0)) {
            throw new IllegalArgumentException("Positive supply and extract flows are required.");
        }
        this.ventilationMode = mode;
        this.airflowBalanceMethod = mode == VentilationMode.BOTH ? method : null;
        this.airflowReferenceSide = this.airflowBalanceMethod == AirflowBalanceMethod.PERCENTAGE ? referenceSide : null;
        this.airflowPercentage = this.airflowBalanceMethod == AirflowBalanceMethod.PERCENTAGE ? percentage : null;
        this.fixedSupplyLps = this.airflowBalanceMethod == AirflowBalanceMethod.FIXED_FLOWS ? supplyLps : null;
        this.fixedExtractLps = this.airflowBalanceMethod == AirflowBalanceMethod.FIXED_FLOWS ? extractLps : null;
    }

    // Sets whether this Room supplies, extracts, or does both.
    public void setVentilationMode(VentilationMode ventilationMode) {
        if (ventilationMode == null) {
            throw new IllegalArgumentException("Ventilation mode must not be null.");
        }
        this.ventilationMode = ventilationMode;
    }

    // Returns the configured ventilation mode, or null if none is set.
    public VentilationMode getVentilationMode() {
        return ventilationMode;
    }

    // Sets the airflow configuration method for a BOTH room.
    public void setAirflowBalanceMethod(AirflowBalanceMethod airflowBalanceMethod) {
        if (airflowBalanceMethod == null) {
            throw new IllegalArgumentException("Airflow balance method must not be null.");
        }
        this.airflowBalanceMethod = airflowBalanceMethod;
    }

    // Returns the selected airflow configuration method, or null if not set.
    public AirflowBalanceMethod getAirflowBalanceMethod() {
        return airflowBalanceMethod;
    }

    // Sets which airflow is the reference for a BOTH Room.
    public void setAirflowReferenceSide(AirflowReferenceSide airflowReferenceSide) {
        if (airflowReferenceSide == null) {
            throw new IllegalArgumentException("Airflow reference side must not be null.");
        }
        this.airflowReferenceSide = airflowReferenceSide;
    }

    // Returns the reference side for a BOTH Room, or null if it is not set.
    public AirflowReferenceSide getAirflowReferenceSide() {
        return airflowReferenceSide;
    }

    // Sets the opposing-airflow percentage from 1 to 100.
    public void setAirflowPercentage(double airflowPercentage) {
        if (airflowPercentage < 1 || airflowPercentage > 100) {
            throw new IllegalArgumentException(
                    "Airflow percentage must be between 1 and 100.");
        }
        this.airflowPercentage = airflowPercentage;
    }

    // Returns the configured percentage, or null if it is not set.
    public Double getAirflowPercentage() {
        return airflowPercentage;
    }

    // Sets the fixed supply airflow; the value must be positive.
    public void setFixedSupplyLps(double fixedSupplyLps) {
        if (fixedSupplyLps <= 0) {
            throw new IllegalArgumentException(
                    "Fixed supply airflow must be greater than zero.");
        }
        this.fixedSupplyLps = fixedSupplyLps;
    }

    // Returns the fixed supply airflow, or null if it is not configured.
    public Double getFixedSupplyLps() {
        return fixedSupplyLps;
    }

    // Sets the fixed extract airflow; the value must be positive.
    public void setFixedExtractLps(double fixedExtractLps) {
        if (fixedExtractLps <= 0) {
            throw new IllegalArgumentException(
                    "Fixed extract airflow must be greater than zero.");
        }
        this.fixedExtractLps = fixedExtractLps;
    }

    // Returns the fixed extract airflow, or null if it is not configured.
    public Double getFixedExtractLps() {
        return fixedExtractLps;
    }

}