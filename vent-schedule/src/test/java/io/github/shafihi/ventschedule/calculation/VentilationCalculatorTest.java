// Tests ventilation calculations and room airflow results.

package io.github.shafihi.ventschedule.calculation;

import org.junit.jupiter.api.Test;

import io.github.shafihi.ventschedule.domain.AirChangesPerHourCriterion;
import io.github.shafihi.ventschedule.domain.AirFlowPerAreaCriterion;
import io.github.shafihi.ventschedule.domain.AirFlowPerPersonCriterion;
import io.github.shafihi.ventschedule.domain.AirflowBalanceMethod;
import io.github.shafihi.ventschedule.domain.AirflowReferenceSide;
import io.github.shafihi.ventschedule.domain.Building;
import io.github.shafihi.ventschedule.domain.CriteriaCombination;
import io.github.shafihi.ventschedule.domain.FixedFlowCriterion;
import io.github.shafihi.ventschedule.domain.Floor;
import io.github.shafihi.ventschedule.domain.Room;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaSet;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaTemplate;
import io.github.shafihi.ventschedule.domain.VentilationMode;
import io.github.shafihi.ventschedule.domain.VentilationSystem;
import io.github.shafihi.ventschedule.domain.Project;

import static org.junit.jupiter.api.Assertions.*;

import java.util.ArrayList;
import java.util.List;
import java.util.OptionalDouble;

public class VentilationCalculatorTest {
    // Calculates airflow in liters per second (L/s) based on area (m2), height (m),
    // and air changes per hour
    @Test
    void calculatesAirflowFromAreaAndHeightInLpsTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        double airflowLps = calculator.calculateAirflowFromAreaAndHeightInLps(10.0, 3.0, 6.0);
        assertEquals(50.0, airflowLps, 0.0001);
    }

    // Calculates airflow in liters per second (L/s) based on volume (m3) and air
    // changes per hour
    @Test
    void calculatesAirflowFromVolumeAndAirChangesPerHourInLpsTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        double airflowLps = calculator.calculateAirflowFromVolumeAndAirChangesPerHourInLps(30.0, 6.0);
        assertEquals(50.0, airflowLps, 0.0001);
    }

    // Calculates airflow in liters per second (L/s) based on area (m2) and rate
    // (L/s per m2)
    @Test
    void calculatesAirflowFromAreaAndRatePerM2InLpsTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        double airflowLps = calculator.calculateAirflowFromAreaAndRatePerM2InLps(10.0, 8.0);
        assertEquals(80.0, airflowLps, 0.0001);
    }

    // Calculates airflow in liters per second (L/s) based on occupancy (number of
    // people) and rate (L/s per person)
    @Test
    void calculatesAirflowInLpsBasedOnOccupancyPerPersonTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        double airflowLps = calculator.calculateAirflowInLpsBasedOnOccupancyPerPerson(5, 10.0);
        assertEquals(50.0, airflowLps, 0.0001);
    }

    // Calculates opposing airflow as a percentage of reference flow
    @Test
    void calculatesOpposingAirflowAsPercentageOfReferenceFlowTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        double extractFlowLps = calculator.calculatesOpposingAirflowAsPercentageOfReferenceFlow(100.0, 90.0);
        assertEquals(90.0, extractFlowLps, 0.0001);
    }

    // Test to ensure that negative room area throws an exception
    @Test
    void rejectsNegativeRoomAreaTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowFromAreaAndHeightInLps(-10.0, 3.0, 6.0);
        });
    }

    // Test to ensure that zero room area throws an exception
    @Test
    void rejectsZeroRoomAreaTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowFromAreaAndHeightInLps(0.0, 3.0, 6.0);
        });
    }

    @Test
    void rejectsNegativeRoomHeightTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowFromAreaAndHeightInLps(10.0, -3.0, 6.0);
        });
    }

    @Test
    void rejectsZeroRoomHeightTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowFromAreaAndHeightInLps(10.0, 0.0, 6.0);
        });
    }

    // Test to ensure that negative air changes per hour throws an exception
    @Test
    void rejectsNegativeAirChangesPerHourTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowFromAreaAndHeightInLps(10.0, 3.0, -6.0);
        });
    }

    // Test to ensure that zero air changes per hour throws an exception
    @Test
    void rejectsZeroAirChangesPerHourTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowFromAreaAndHeightInLps(10.0, 3.0, 0.0);
        });
    }

    // Test to ensure that negative volume throws an exception
    @Test
    void rejectsNegativeVolumeTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowFromVolumeAndAirChangesPerHourInLps(-30.0, 6.0);
        });
    }

    // Test to ensure that zero volume throws an exception
    @Test
    void rejectsZeroVolumeTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowFromVolumeAndAirChangesPerHourInLps(0.0, 6.0);
        });
    }

    // Test to ensure that negative air changes per hour throws an exception when
    // using direct volume
    @Test
    void rejectsNegativeAirChangesPerHourWithDirectVolumeTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowFromVolumeAndAirChangesPerHourInLps(30.0, -6.0);
        });
    }

    // Test to ensure that zero air changes per hour throws an exception when using
    // direct volume
    @Test
    void rejectsZeroAirChangesPerHourWithDirectVolumeTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowFromVolumeAndAirChangesPerHourInLps(30.0, 0.0);
        });
    }

    // Test to ensure that negative area throws an exception when using area and
    // rate
    @Test
    void rejectsNegativeAreaWithRatePerM2Test() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowFromAreaAndRatePerM2InLps(-10.0, 8.0);
        });
    }

    // Test to ensure that zero area throws an exception when using area and rate
    @Test
    void rejectsZeroAreaWithRatePerM2Test() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowFromAreaAndRatePerM2InLps(0.0, 8.0);
        });
    }

    // Test to ensure that negative rate per area throws an exception when using
    // area and rate
    @Test
    void rejectsNegativeRatePerM2Test() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowFromAreaAndRatePerM2InLps(10.0, -8.0);
        });
    }

    // Test to ensure that zero rate per area throws an exception when using area
    // and rate
    @Test
    void rejectsZeroRatePerM2Test() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowFromAreaAndRatePerM2InLps(10.0, 0.0);
        });
    }

    // Test to ensure that negative number of people throws an exception when using
    // occupancy
    @Test
    void rejectsNegativeNumberOfPeopleTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowInLpsBasedOnOccupancyPerPerson(-5, 10.0);
        });
    }

    // Test to ensure zero number of people throws an exception when using occupancy
    @Test
    void rejectsZeroNumberOfPeopleTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowInLpsBasedOnOccupancyPerPerson(0, 10.0);
        });
    }

    // Test to ensure that negative rate per person throws an exception when using
    // occupancy
    @Test
    void rejectsNegativeRatePerPersonTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowInLpsBasedOnOccupancyPerPerson(5, -10.0);
        });
    }

    // Test to ensure that zero rate per person throws an exception when using
    // occupancy
    @Test
    void rejectsZeroRatePerPersonTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculateAirflowInLpsBasedOnOccupancyPerPerson(5, 0.0);
        });
    }

    // Test to ensure that a percentage above 100% throws an exception when
    // calculating opposing airflow
    @Test
    void rejectsPercentageAbove100Test() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculatesOpposingAirflowAsPercentageOfReferenceFlow(100.0, 110.0);
        });
    }

    // Test to ensure that a percentage below 1% throws an exception when
    // calculating opposing airflow
    @Test
    void rejectsPercentageBelow1Test() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculatesOpposingAirflowAsPercentageOfReferenceFlow(100.0, -10.0);
        });
    }

    // Test to ensure that a percentage of 0% throws an exception when calculating
    // opposing airflow
    @Test
    void rejectsPercentageOf0Test() {
        VentilationCalculator calculator = new VentilationCalculator();
        assertThrows(IllegalArgumentException.class, () -> {
            calculator.calculatesOpposingAirflowAsPercentageOfReferenceFlow(100.0, 0.0);
        });
    }

    // Test to ensure that multiple criteria airflow results are summed correctly in
    // liters per second (L/s)
    @Test
    void sumsAirflowResultsFromMultipleCriteriaInLpsTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        double totalAirflowLps = calculator.sumsAirflowResultsFromMultipleCriteriaInLps(List.of(30.0, 50.0));
        assertEquals(80.0, totalAirflowLps, 0.0001);
    }

    // Test to ensure sum choice keeps breakdown and calculates total correctly.
    @Test
    void sumChoiceKeepsBreakdownAndCalculatesTotalTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        List<Double> airflowResults = List.of(30.0, 50.0);

        AirflowCombinationResult result = calculator.combineAirflowResultsInLps(
                airflowResults, CriteriaCombination.SUM);

        assertEquals(airflowResults, result.individualAirflowsLps());
        assertEquals(OptionalDouble.of(80.0), result.totalAirflowLps());
    }

    // Test to ensure compare choice does not calculate total
    @Test
    void compareChoiceKeepsBreakdownAndDoesNotCalculateTotalTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        List<Double> airflowResults = List.of(30.0, 50.0);

        AirflowCombinationResult result = calculator.combineAirflowResultsInLps(
                airflowResults, CriteriaCombination.COMPARE);
        assertEquals(airflowResults, result.individualAirflowsLps());
        assertEquals(OptionalDouble.empty(), result.totalAirflowLps());
    }

    @Test
    void defensivelyCopiesIndividualAirflowsTest() {
        List<Double> airflowResults = new ArrayList<>(List.of(30.0, 50.0));
        AirflowCombinationResult result = new AirflowCombinationResult(
                airflowResults, OptionalDouble.empty());

        airflowResults.clear();

        assertEquals(List.of(30.0, 50.0), result.individualAirflowsLps());
        assertThrows(UnsupportedOperationException.class,
                () -> result.individualAirflowsLps().add(80.0));
    }

    @Test
    void calculatesAndCombinesCriteriaSetForRoomTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        VentilationCriteriaSet criteriaSet = new VentilationCriteriaSet(
                List.of(
                        new AirFlowPerAreaCriterion(5.0),
                        new AirFlowPerPersonCriterion(10.0)),
                CriteriaCombination.SUM);

        AirflowCombinationResult result = calculator.calculateAirflowForCriteriaSetInLps(
                criteriaSet, 20.0, 3.0, 3);

        assertEquals(List.of(100.0, 30.0), result.individualAirflowsLps());
        assertEquals(OptionalDouble.of(130.0), result.totalAirflowLps());
    }

    @Test
    void calculatesAirChangesCriterionForRoomTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        VentilationCriteriaSet criteriaSet = new VentilationCriteriaSet(
                List.of(new AirChangesPerHourCriterion(6.0)),
                CriteriaCombination.SUM);

        AirflowCombinationResult result = calculator.calculateAirflowForCriteriaSetInLps(
                criteriaSet, 10.0, 3.0, 3);

        assertEquals(List.of(50.0), result.individualAirflowsLps());
        assertEquals(OptionalDouble.of(50.0), result.totalAirflowLps());
    }

    @Test
    void calculatesAirChangesCriterionFromRoomVolumeTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        VentilationCriteriaSet criteriaSet = new VentilationCriteriaSet(
                List.of(new AirChangesPerHourCriterion(6.0)),
                CriteriaCombination.SUM);

        AirflowCombinationResult result = calculator.calculateAirflowForCriteriaSetFromVolumeInLps(
                criteriaSet, 30.0);

        assertEquals(List.of(50.0), result.individualAirflowsLps());
        assertEquals(OptionalDouble.of(50.0), result.totalAirflowLps());
    }

    @Test
    void calculatesFixedFlowCriterionForRoomTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        VentilationCriteriaSet criteriaSet = new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(75.0)),
                CriteriaCombination.SUM);

        AirflowCombinationResult result = calculator.calculateAirflowForCriteriaSetInLps(
                criteriaSet, 20.0, 3.0, 3);

        assertEquals(List.of(75.0), result.individualAirflowsLps());
        assertEquals(OptionalDouble.of(75.0), result.totalAirflowLps());
    }

    @Test
    void calculatesFixedFlowCriterionFromRoomVolumeTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        VentilationCriteriaSet criteriaSet = new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(75.0)),
                CriteriaCombination.SUM);

        AirflowCombinationResult result = calculator.calculateAirflowForCriteriaSetFromVolumeInLps(
                criteriaSet, 30.0);

        assertEquals(List.of(75.0), result.individualAirflowsLps());
        assertEquals(OptionalDouble.of(75.0), result.totalAirflowLps());
    }

    // Tests that an extract reference produces a supply-heavy result at the
    // configured percentage.
    @Test
    void calculatesBothFlowsWithExtractAsReferenceTest() {
        VentilationCalculator calculator = new VentilationCalculator();

        RoomAirflowResult result = calculator.calculateRoomAirflowResultFromReferenceInLps(
                100.0, 90.0, AirflowReferenceSide.EXTRACT);

        assertEquals(90.0, result.supplyLps(), 0.0001);
        assertEquals(100.0, result.extractLps(), 0.0001);
        assertEquals(AirflowBalanceStatus.NEGATIVE, result.balanceStatus());
    }

    // Tests that a supply reference produces an extract flow at the configured
    // percentage.
    @Test
    void calculatesBothFlowsWithSupplyAsReferenceTest() {
        VentilationCalculator calculator = new VentilationCalculator();

        RoomAirflowResult result = calculator.calculateRoomAirflowResultFromReferenceInLps(
                100.0, 90.0, AirflowReferenceSide.SUPPLY);

        assertEquals(100.0, result.supplyLps(), 0.0001);
        assertEquals(90.0, result.extractLps(), 0.0001);
        assertEquals(AirflowBalanceStatus.POSITIVE, result.balanceStatus());
    }

    // Tests that a supply-only room has zero extract airflow.
    @Test
    void calculatesSupplyOnlyRoomAirflowTest() {
        VentilationCalculator calculator = new VentilationCalculator();

        RoomAirflowResult result = calculator.calculateRoomAirflowResultInLps(
                100.0,
                VentilationMode.SUPPLY);

        assertEquals(100.0, result.supplyLps(), 0.0001);
        assertEquals(0.0, result.extractLps(), 0.0001);
        assertEquals(AirflowBalanceStatus.POSITIVE, result.balanceStatus());
    }

    // Tests that an extract-only room has zero supply airflow.
    @Test
    void calculatesExtractOnlyRoomAirflowTest() {
        VentilationCalculator calculator = new VentilationCalculator();

        RoomAirflowResult result = calculator.calculateRoomAirflowResultInLps(
                100.0,
                VentilationMode.EXTRACT);

        assertEquals(0.0, result.supplyLps(), 0.0001);
        assertEquals(100.0, result.extractLps(), 0.0001);
        assertEquals(AirflowBalanceStatus.NEGATIVE, result.balanceStatus());
    }

    // Tests that supply and extract totals are calculated across several room
    // results.
    @Test
    void sumsSupplyAndExtractAcrossRoomsTest() {
        VentilationCalculator calculator = new VentilationCalculator();
        List<RoomAirflowResult> rooms = List.of(
                new RoomAirflowResult(100.0, 90.0),
                new RoomAirflowResult(0.0, 40.0),
                new RoomAirflowResult(50.0, 0.0));

        RoomAirflowTotals totals = calculator.sumsRoomAirflowResultsInLps(rooms);

        assertEquals(150.0, totals.supplyLps(), 0.0001);
        assertEquals(130.0, totals.extractLps(), 0.0001);
    }

    // Tests that a BOTH room configured with fixed flows produces both airflow
    // values.
    @Test
    void calculatesBothRoomFromFixedFlowsTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.BOTH);
        room.setAirflowBalanceMethod(AirflowBalanceMethod.FIXED_FLOWS);
        room.setFixedSupplyLps(100.0);
        room.setFixedExtractLps(90.0);

        RoomAirflowResult result = new VentilationCalculator().calculateRoomAirflowResult(room);

        assertEquals(100.0, result.supplyLps(), 0.0001);
        assertEquals(90.0, result.extractLps(), 0.0001);
        assertEquals(AirflowBalanceStatus.POSITIVE, result.balanceStatus());
    }

    // Tests that a SUPPLY-only room produces supply airflow and zero extract
    // airflow.
    // Tests that a SUPPLY-only room uses its criteria airflow and has zero extract.
    @Test
    void calculatesSupplyOnlyRoomFromCriteriaTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.SUPPLY);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(100.0)),
                CriteriaCombination.SUM));

        RoomAirflowResult result = new VentilationCalculator().calculateRoomAirflowResult(room);

        assertEquals(100.0, result.supplyLps(), 0.0001);
        assertEquals(0.0, result.extractLps(), 0.0001);
    }

    // Tests that an EXTRACT-only room uses its criteria airflow and has zero
    // supply.
    @Test
    void calculatesExtractOnlyRoomFromCriteriaTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.EXTRACT);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(80.0)),
                CriteriaCombination.SUM));

        RoomAirflowResult result = new VentilationCalculator().calculateRoomAirflowResult(room);

        assertEquals(0.0, result.supplyLps(), 0.0001);
        assertEquals(80.0, result.extractLps(), 0.0001);
    }

    // Tests that a room's explicit volume is used for its ACH airflow calculation.
    @Test
    void calculatesSupplyOnlyRoomAchFromExplicitVolumeTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVolumeM3(30.0);
        room.setVentilationMode(VentilationMode.SUPPLY);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new AirChangesPerHourCriterion(6.0)),
                CriteriaCombination.SUM));

        RoomAirflowResult result = new VentilationCalculator().calculateRoomAirflowResult(room);

        assertEquals(50.0, result.supplyLps(), 0.0001);
        assertEquals(0.0, result.extractLps(), 0.0001);
    }

    @Test
    void calculatesAchForRoomWithoutDimensions() {
        Room room = new Room("Reception", null, null, 30.0);
        room.setVentilationMode(VentilationMode.SUPPLY);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new AirChangesPerHourCriterion(6.0)), CriteriaCombination.SUM));

        assertEquals(50.0, new VentilationCalculator().calculateRoomAirflowResult(room).supplyLps(), 0.0001);
    }

    @Test
    void reportsMissingAreaForPerAreaCriterion() {
        Room room = new Room("Reception", null, null, 30.0);
        room.setVentilationMode(VentilationMode.SUPPLY);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new AirFlowPerAreaCriterion(5.0)), CriteriaCombination.SUM));

        IllegalStateException error = assertThrows(IllegalStateException.class,
                () -> new VentilationCalculator().calculateRoomAirflowResult(room));
        assertEquals("Room area is required for a per-area criterion.", error.getMessage());
    }

    // Tests that a per-person criterion uses the Room's stored occupancy.
    @Test
    void calculatesSupplyOnlyRoomAirflowPerPersonTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setNumberOfPeople(3);
        room.setVentilationMode(VentilationMode.SUPPLY);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new AirFlowPerPersonCriterion(10.0)),
                CriteriaCombination.SUM));

        RoomAirflowResult result = new VentilationCalculator().calculateRoomAirflowResult(room);

        assertEquals(30.0, result.supplyLps(), 0.0001);
        assertEquals(0.0, result.extractLps(), 0.0001);
    }

    // Tests that a SUPPLY room uses its assigned template when it has no override.
    @Test
    void calculatesSupplyOnlyRoomFromCriteriaTemplateTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.SUPPLY);

        VentilationCriteriaSet templateCriteria = new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(100.0)),
                CriteriaCombination.SUM);
        room.setCriteriaTemplate(
                new VentilationCriteriaTemplate("Reception criteria", templateCriteria));

        RoomAirflowResult result = new VentilationCalculator().calculateRoomAirflowResult(room);

        assertEquals(100.0, result.supplyLps(), 0.0001);
        assertEquals(0.0, result.extractLps(), 0.0001);
    }

    // Tests that a BOTH room calculates its opposing flow from its criteria and
    // percentage.
    @Test
    void calculatesBothRoomFromPercentageTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.BOTH);
        room.setAirflowBalanceMethod(AirflowBalanceMethod.PERCENTAGE);
        room.setAirflowReferenceSide(AirflowReferenceSide.SUPPLY);
        room.setAirflowPercentage(90.0);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(100.0)),
                CriteriaCombination.SUM));

        RoomAirflowResult result = new VentilationCalculator().calculateRoomAirflowResult(room);

        assertEquals(100.0, result.supplyLps(), 0.0001);
        assertEquals(90.0, result.extractLps(), 0.0001);
        assertEquals(AirflowBalanceStatus.POSITIVE, result.balanceStatus());
    }

    // Tests that a BOTH room can use extract as its percentage reference.
    @Test
    void calculatesBothRoomPercentageWithExtractReferenceTest() {
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.BOTH);
        room.setAirflowBalanceMethod(AirflowBalanceMethod.PERCENTAGE);
        room.setAirflowReferenceSide(AirflowReferenceSide.EXTRACT);
        room.setAirflowPercentage(90.0);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(100.0)),
                CriteriaCombination.SUM));

        RoomAirflowResult result = new VentilationCalculator().calculateRoomAirflowResult(room);

        assertEquals(90.0, result.supplyLps(), 0.0001);
        assertEquals(100.0, result.extractLps(), 0.0001);
        assertEquals(AirflowBalanceStatus.NEGATIVE, result.balanceStatus());
    }

    // Tests system airflow totals count each included room only once.
    @Test
    void calculatesVentilationSystemTotalsWithoutDoubleCountingRoomsTest() {
        VentilationSystem system = new VentilationSystem("AHU-1");
        Building building = new Building("Main block");
        Floor groundFloor = new Floor("Ground floor");
        Floor firstFloor = new Floor("First floor");
        Room reception = new Room("Reception", 20.0, 3.0);
        Room office = new Room("Office", 15.0, 2.8);

        reception.setVentilationMode(VentilationMode.SUPPLY);
        reception.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(100.0)),
                CriteriaCombination.SUM));
        office.setVentilationMode(VentilationMode.EXTRACT);
        office.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(80.0)),
                CriteriaCombination.SUM));

        groundFloor.addRoom(reception);
        firstFloor.addRoom(office);
        building.addFloor(groundFloor);
        building.addFloor(firstFloor);

        system.addRoom(reception);
        system.addFloor(groundFloor);
        system.addBuilding(building);

        RoomAirflowTotals totals = new VentilationCalculator().calculateAirflowTotalsForVentilationSystemInLps(system);

        assertEquals(100.0, totals.supplyLps(), 0.0001);
        assertEquals(80.0, totals.extractLps(), 0.0001);
    }

    // Tests floor airflow totals include only rooms on that floor.
    @Test
    void calculatesFloorAirflowTotalsFromItsRoomsTest() {
        Building building = new Building("Main block");
        Floor groundFloor = new Floor("Ground floor");
        Floor firstFloor = new Floor("First floor");
        Room reception = new Room("Reception", 20.0, 3.0);
        Room bathroom = new Room("Bathroom", 10.0, 2.8);
        Room office = new Room("Office", 15.0, 2.8);

        reception.setVentilationMode(VentilationMode.SUPPLY);
        reception.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(100.0)),
                CriteriaCombination.SUM));
        bathroom.setVentilationMode(VentilationMode.EXTRACT);
        bathroom.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(80.0)),
                CriteriaCombination.SUM));
        office.setVentilationMode(VentilationMode.SUPPLY);
        office.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(500.0)),
                CriteriaCombination.SUM));

        building.addFloor(groundFloor);
        building.addFloor(firstFloor);
        groundFloor.addRoom(reception);
        groundFloor.addRoom(bathroom);
        firstFloor.addRoom(office);

        RoomAirflowTotals totals = new VentilationCalculator().calculateAirflowTotalsForFloorInLps(groundFloor);

        assertEquals(100.0, totals.supplyLps(), 0.0001);
        assertEquals(80.0, totals.extractLps(), 0.0001);
    }

    // Tests totals skip incomplete rooms and report how many were excluded.
    @Test
    void floorTotalsExcludeIncompleteRoomsAndCountThemTest() {
        Floor floor = new Floor("Ground floor");
        Room reception = new Room("Reception", 20.0, 3.0);
        Room unfinished = new Room("Unfinished", 10.0, 2.8);
        reception.setVentilationMode(VentilationMode.SUPPLY);
        reception.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(100.0)),
                CriteriaCombination.SUM));
        floor.addRoom(reception);
        floor.addRoom(unfinished);

        RoomAirflowTotals totals = new VentilationCalculator().calculateAirflowTotalsForFloorInLps(floor);

        assertEquals(100.0, totals.supplyLps(), 0.0001);
        assertEquals(0.0, totals.extractLps(), 0.0001);
        assertEquals(1, totals.incompleteRoomCount());
    }

    // Tests building airflow totals include rooms across its floors only.
    @Test
    void calculatesBuildingAirflowTotalsAcrossFloorsTest() {
        Building mainBuilding = new Building("Main block");
        Floor groundFloor = new Floor("Ground floor");
        Floor firstFloor = new Floor("First floor");
        Building annex = new Building("Annex");
        Floor annexFloor = new Floor("Ground floor");

        Room reception = new Room("Reception", 20.0, 3.0);
        Room bathroom = new Room("Bathroom", 10.0, 2.8);
        Room annexRoom = new Room("Annex room", 15.0, 2.8);

        reception.setVentilationMode(VentilationMode.SUPPLY);
        reception.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(100.0)),
                CriteriaCombination.SUM));
        bathroom.setVentilationMode(VentilationMode.EXTRACT);
        bathroom.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(80.0)),
                CriteriaCombination.SUM));
        annexRoom.setVentilationMode(VentilationMode.EXTRACT);
        annexRoom.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(500.0)),
                CriteriaCombination.SUM));

        mainBuilding.addFloor(groundFloor);
        mainBuilding.addFloor(firstFloor);
        annex.addFloor(annexFloor);
        groundFloor.addRoom(reception);
        firstFloor.addRoom(bathroom);
        annexFloor.addRoom(annexRoom);

        RoomAirflowTotals totals = new VentilationCalculator().calculateAirflowTotalsForBuildingInLps(mainBuilding);

        assertEquals(100.0, totals.supplyLps(), 0.0001);
        assertEquals(80.0, totals.extractLps(), 0.0001);
    }

    // Tests project airflow totals include its buildings only.
    @Test
    void calculatesProjectAirflowTotalsAcrossBuildingsTest() {
        Project project = new Project("Office refit");
        Building officeBuilding = new Building("Office building");
        Building warehouse = new Building("Warehouse");
        Project otherProject = new Project("Other project");
        Building otherBuilding = new Building("Other building");

        Floor officeFloor = new Floor("Ground floor");
        Floor warehouseFloor = new Floor("Ground floor");
        Floor otherFloor = new Floor("Ground floor");

        Room reception = new Room("Reception", 20.0, 3.0);
        Room loadingBay = new Room("Loading bay", 30.0, 4.0);
        Room otherRoom = new Room("Other room", 15.0, 2.8);

        reception.setVentilationMode(VentilationMode.SUPPLY);
        reception.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(100.0)),
                CriteriaCombination.SUM));
        loadingBay.setVentilationMode(VentilationMode.EXTRACT);
        loadingBay.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(80.0)),
                CriteriaCombination.SUM));
        otherRoom.setVentilationMode(VentilationMode.SUPPLY);
        otherRoom.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(500.0)),
                CriteriaCombination.SUM));

        project.addBuilding(officeBuilding);
        project.addBuilding(warehouse);
        otherProject.addBuilding(otherBuilding);
        officeBuilding.addFloor(officeFloor);
        warehouse.addFloor(warehouseFloor);
        otherBuilding.addFloor(otherFloor);
        officeFloor.addRoom(reception);
        warehouseFloor.addRoom(loadingBay);
        otherFloor.addRoom(otherRoom);

        RoomAirflowTotals totals = new VentilationCalculator().calculateAirflowTotalsForProjectInLps(project);

        assertEquals(100.0, totals.supplyLps(), 0.0001);
        assertEquals(80.0, totals.extractLps(), 0.0001);
    }

    // Tests a room uses its selected criterion from a COMPARE criteria set.
    @Test
    void calculatesRoomUsingSelectedCompareCriterionTest() {
        VentilationCriteriaSet criteriaSet = new VentilationCriteriaSet(
                List.of(
                        new FixedFlowCriterion(40.0),
                        new FixedFlowCriterion(80.0)),
                CriteriaCombination.COMPARE);
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.SUPPLY);
        room.setCriteriaSetOverride(criteriaSet);
        room.setSelectedCriterionId(criteriaSet.criteria().get(1).id());

        RoomAirflowResult result = new VentilationCalculator().calculateRoomAirflowResult(room);

        assertEquals(80.0, result.supplyLps(), 0.0001);
        assertEquals(0.0, result.extractLps(), 0.0001);
    }
}
