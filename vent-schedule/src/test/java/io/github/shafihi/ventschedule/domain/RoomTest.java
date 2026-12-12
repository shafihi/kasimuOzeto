// Tests Room name validation and domain behavior.
package io.github.shafihi.ventschedule.domain;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;

import org.junit.jupiter.api.Test;

public class RoomTest {
    // Tests that a Room cannot be created with a null name.
    @Test
    void rejectsNullRoomNameTest() {
        assertThrows(
                IllegalArgumentException.class,
                () -> new Room(null, 20.0, 3.0));
    }

    // Tests that a Room cannot be created with a whitespace-only name.
    @Test
    void rejectsBlankRoomNameTest() {
        assertThrows(
                IllegalArgumentException.class,
                () -> new Room("   ", 20.0, 3.0));
    }

    // Tests that a Room can be created with a meaningful name.
    @Test
    void acceptsValidRoomNameTest() {
        Room room = new Room("Reception", 20.0, 3.0);

        assertEquals("Reception", room.getName());
    }

    // Tests that a Room can be created with positive area and height.
    @Test
    void acceptsValidRoomDimensionsTest() {
        Room room = new Room("Reception", 20.0, 3.0);

        assertEquals(20.0, room.getAreaM2(), 0.0001);
        assertEquals(3.0, room.getHeightM(), 0.0001);
    }

    // Tests that room volume is derived from its positive area and height.
    @Test
    void derivesVolumeFromAreaAndHeightTest() {
        Room room = new Room("Reception", 20.0, 3.0);

        assertEquals(60.0, room.getVolumeM3(), 0.0001);
    }

    // Tests that an explicitly entered room volume overrides the derived volume.
    @Test
    void usesExplicitRoomVolumeTest() {
        Room room = new Room("Reception", 20.0, 3.0);

        room.setVolumeM3(75.0);

        assertEquals(75.0, room.getVolumeM3(), 0.0001);
    }

    // Tests that zero is rejected as an explicit room volume.
    @Test
    void rejectsZeroExplicitRoomVolumeTest() {
        Room room = new Room("Reception", 20.0, 3.0);

        assertThrows(
                IllegalArgumentException.class,
                () -> room.setVolumeM3(0.0));
    }

    // Tests that a negative value is rejected as an explicit room volume.
    @Test
    void rejectsNegativeExplicitRoomVolumeTest() {
        Room room = new Room("Reception", 20.0, 3.0);

        assertThrows(
                IllegalArgumentException.class,
                () -> room.setVolumeM3(-75.0));
    }

    // Tests that a Room cannot be assigned a null criteria template.
    @Test
    void rejectsNullCriteriaTemplateTest() {
        Room room = new Room("Reception", 20.0, 3.0);

        assertThrows(
                IllegalArgumentException.class,
                () -> room.setCriteriaTemplate(null));
    }

    // Tests that a valid criteria template is assigned to a Room.
    @Test
    void assignsValidCriteriaTemplateTest() {
        VentilationCriteriaSet criteriaSet = new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(75.0)),
                CriteriaCombination.COMPARE);

        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate("Office", criteriaSet);

        Room room = new Room("Reception", 20.0, 3.0);
        room.setCriteriaTemplate(template);

        assertSame(template, room.getCriteriaTemplate());
    }

    // Tests that a Room cannot be given a null criteria-set override.
    @Test
    void rejectsNullCriteriaSetOverrideTest() {
        Room room = new Room("Reception", 20.0, 3.0);

        assertThrows(
                IllegalArgumentException.class,
                () -> room.setCriteriaSetOverride(null));
    }

    // Tests that a valid criteria-set override is assigned to a Room.
    @Test
    void assignsValidCriteriaSetOverrideTest() {
        VentilationCriteriaSet override = new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(75.0)),
                CriteriaCombination.SUM);

        Room room = new Room("Reception", 20.0, 3.0);
        room.setCriteriaSetOverride(override);

        assertSame(override, room.getCriteriaSetOverride());
    }

    // Tests that room-specific criteria take precedence over a reusable template.
    @Test
    void effectiveCriteriaUsesRoomOverrideTest() {
        VentilationCriteriaSet templateCriteria = new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(50.0)),
                CriteriaCombination.SUM);

        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate("Office", templateCriteria);

        VentilationCriteriaSet overrideCriteria = new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(75.0)),
                CriteriaCombination.SUM);

        Room room = new Room("Reception", 20.0, 3.0);
        room.setCriteriaTemplate(template);
        room.setCriteriaSetOverride(overrideCriteria);

        assertSame(overrideCriteria, room.getEffectiveCriteriaSet());
    }

    // Tests that a reusable template is used when there is no room override.
    @Test
    void effectiveCriteriaFallsBackToTemplateTest() {
        VentilationCriteriaSet templateCriteria = new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(50.0)),
                CriteriaCombination.SUM);

        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate("Office", templateCriteria);

        Room room = new Room("Reception", 20.0, 3.0);
        room.setCriteriaTemplate(template);

        assertSame(templateCriteria, room.getEffectiveCriteriaSet());
    }

    // Tests that a Room cannot be assigned a null ventilation mode.
    @Test
    void rejectsNullVentilationModeTest() {
        Room room = new Room("Reception", 20.0, 3.0);

        assertThrows(
                IllegalArgumentException.class,
                () -> room.setVentilationMode(null));
    }

    // Tests that a valid ventilation mode is assigned to a Room.
    @Test
    void assignsVentilationModeTest() {
        Room room = new Room("Reception", 20.0, 3.0);

        room.setVentilationMode(VentilationMode.BOTH);

        assertEquals(VentilationMode.BOTH, room.getVentilationMode());
    }

    // Tests that a BOTH room cannot be configured with a null reference side.
    @Test
    void rejectsNullAirflowReferenceSideTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.BOTH);

        assertThrows(
                IllegalArgumentException.class,
                () -> room.setAirflowReferenceSide(null));
    }

    // Tests that a valid airflow reference side is assigned to a BOTH Room.
    @Test
    void assignsAirflowReferenceSideTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.BOTH);

        room.setAirflowReferenceSide(AirflowReferenceSide.SUPPLY);

        assertEquals(
                AirflowReferenceSide.SUPPLY,
                room.getAirflowReferenceSide());
    }

    // Tests that a BOTH room rejects an opposing-airflow percentage outside 1–100.
    @Test
    void rejectsInvalidAirflowPercentageTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.BOTH);

        assertThrows(
                IllegalArgumentException.class,
                () -> room.setAirflowPercentage(0.0));
    }

    // Tests that a fixed supply value must be positive.
    @Test
    void rejectsNegativeFixedSupplyTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.SUPPLY);

        assertThrows(
                IllegalArgumentException.class,
                () -> room.setFixedSupplyLps(-10.0));
    }

    // Tests that a positive fixed supply airflow is stored on the Room.
    @Test
    void assignsFixedSupplyLpsTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.SUPPLY);

        room.setFixedSupplyLps(100.0);

        assertEquals(100.0, room.getFixedSupplyLps(), 0.0001);
    }

    // Tests that a positive fixed extract airflow is stored on the Room.
    @Test
    void assignsFixedExtractLpsTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.EXTRACT);

        room.setFixedExtractLps(80.0);

        assertEquals(80.0, room.getFixedExtractLps(), 0.0001);
    }

    // Tests that a BOTH room can select independent fixed supply and extract flows.
    @Test
    void selectsFixedFlowsForBothModeTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.BOTH);

        room.setAirflowBalanceMethod(AirflowBalanceMethod.FIXED_FLOWS);

        assertEquals(
                AirflowBalanceMethod.FIXED_FLOWS,
                room.getAirflowBalanceMethod());
    }

    // Tests that a BOTH room can select percentage-based airflow.
    @Test
    void selectsPercentageForBothModeTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.BOTH);

        room.setAirflowBalanceMethod(AirflowBalanceMethod.PERCENTAGE);

        assertEquals(
                AirflowBalanceMethod.PERCENTAGE,
                room.getAirflowBalanceMethod());
    }

    // Tests that a Room stores its number of people.
    @Test
    void assignsNumberOfPeopleTest() {
        Room room = new Room("Reception", 20.0, 3.0);

        room.setNumberOfPeople(3);

        assertEquals(3, room.getNumberOfPeople());
    }

    // Tests that a Room rejects zero people.
    @Test
    void rejectsZeroNumberOfPeopleTest() {
        Room room = new Room("Reception", 20.0, 3.0);

        assertThrows(
                IllegalArgumentException.class,
                () -> room.setNumberOfPeople(0));
    }

    // Tests that a Room rejects negative occupancy.
    @Test
    void rejectsNegativeNumberOfPeopleTest() {
        Room room = new Room("Reception", 20.0, 3.0);

        assertThrows(
                IllegalArgumentException.class,
                () -> room.setNumberOfPeople(-1));
    }

}
