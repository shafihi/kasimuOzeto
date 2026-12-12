// Provides plain Java ventilation airflow calculations.

package io.github.shafihi.ventschedule.calculation;

import java.util.ArrayList;
import java.util.List;
import java.util.OptionalDouble;

import io.github.shafihi.ventschedule.domain.AirChangesPerHourCriterion;
import io.github.shafihi.ventschedule.domain.AirFlowPerAreaCriterion;
import io.github.shafihi.ventschedule.domain.AirFlowPerPersonCriterion;
import io.github.shafihi.ventschedule.domain.AirflowReferenceSide;
import io.github.shafihi.ventschedule.domain.Building;
import io.github.shafihi.ventschedule.domain.CriteriaCombination;
import io.github.shafihi.ventschedule.domain.FixedFlowCriterion;
import io.github.shafihi.ventschedule.domain.Floor;
import io.github.shafihi.ventschedule.domain.Project;
import io.github.shafihi.ventschedule.domain.VentilationMode;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaSet;
import io.github.shafihi.ventschedule.domain.VentilationCriterion;
import io.github.shafihi.ventschedule.domain.AirflowBalanceMethod;
import io.github.shafihi.ventschedule.domain.Room;
import io.github.shafihi.ventschedule.domain.VentilationSystem;

public class VentilationCalculator {

    // Calculates airflow in liters per second (L/s) based on area (m2), height (m),
    public double calculateAirflowFromAreaAndHeightInLps(double areaM2,
            double heightM, double airchangesPerHour) {
        // Validate inputs
        if (areaM2 <= 0) {
            throw new IllegalArgumentException("Area must be greater than zero.");
        }
        if (heightM <= 0) {
            throw new IllegalArgumentException("Height must be greater than zero.");
        }
        if (airchangesPerHour <= 0) {
            throw new IllegalArgumentException("Air changes per hour must be greater than zero.");
        }
        return (areaM2 * heightM * airchangesPerHour) / 3.6;
        // returns airflow in liters per second (L/s)
    }

    // Calculates airflow in liters per second (L/s) based on volume (m3) and air
    public double calculateAirflowFromVolumeAndAirChangesPerHourInLps(double volumeM3,

            double airchangesPerHour) {
        // Validate inputs
        if (volumeM3 <= 0) {
            throw new IllegalArgumentException("Volume must be greater than zero.");
        }
        if (airchangesPerHour <= 0) {
            throw new IllegalArgumentException("Air changes per hour must be greater than zero.");
        }
        return (volumeM3 * airchangesPerHour) / 3.6;
        // returns airflow in liters per second (L/s)
    }

    // Calculates airflow in liters per second (L/s) based on area (m2) and rate
    public double calculateAirflowFromAreaAndRatePerM2InLps(double areaM2,
            double rateLpsPerM2) {
        // Validate inputs
        if (areaM2 <= 0) {
            throw new IllegalArgumentException("Area must be greater than zero.");
        }
        if (rateLpsPerM2 <= 0) {
            throw new IllegalArgumentException("Rate must be greater than zero.");
        }
        return areaM2 * rateLpsPerM2;
        // returns airflow in liters per second (L/s)
    }

    // Calculates airflow in liters per second (L/s) based on occupancy (number of
    public double calculateAirflowInLpsBasedOnOccupancyPerPerson(int numberOfPeople,
            double rateLpsPerPerson) {
        // Validate inputs
        if (numberOfPeople <= 0) {
            throw new IllegalArgumentException("Number of people must be greater than zero.");
        }
        if (rateLpsPerPerson <= 0) {
            throw new IllegalArgumentException("Rate must be greater than zero.");
        }
        return numberOfPeople * rateLpsPerPerson;
        // returns airflow in liters per second (L/s)
    }

    // Calculates opposing airflow as a percentage of reference flow
    public double calculatesOpposingAirflowAsPercentageOfReferenceFlow(double referenceFlowLps,
            double percentageOfReferenceFlow) {
        // Validate inputs

        if (percentageOfReferenceFlow < 1 || percentageOfReferenceFlow > 100) {
            throw new IllegalArgumentException("Percentage of reference flow must be between 1 and 100.");
        }

        return referenceFlowLps * (percentageOfReferenceFlow / 100.0);
        // returns opposing airflow in liters per second (L/s)
    }

    // Calculates both room flows from a reference side and opposing-flow
    // percentage.
    public RoomAirflowResult calculateRoomAirflowResultFromReferenceInLps(
            double referenceFlowLps,
            double percentageOfReferenceFlow,
            AirflowReferenceSide referenceSide) {
        double opposingFlowLps = calculatesOpposingAirflowAsPercentageOfReferenceFlow(
                referenceFlowLps, percentageOfReferenceFlow);

        return switch (referenceSide) {
            case SUPPLY -> new RoomAirflowResult(referenceFlowLps, opposingFlowLps);
            case EXTRACT -> new RoomAirflowResult(opposingFlowLps, referenceFlowLps);
        };
    }

    // Calculates a one-way room result, with zero airflow on the inactive side.
    public RoomAirflowResult calculateRoomAirflowResultInLps(
            double airflowLps,
            VentilationMode mode) {
        return switch (mode) {
            case SUPPLY -> new RoomAirflowResult(airflowLps, 0.0);
            case EXTRACT -> new RoomAirflowResult(0.0, airflowLps);
            case BOTH -> throw new IllegalArgumentException(
                    "BOTH mode requires a reference flow, percentage, and reference side.");
        };
    }

    // Calculates the final supply and extract flows from a room's configuration.
    public RoomAirflowResult calculateRoomAirflowResult(Room room) {
        if (room == null) {
            throw new IllegalArgumentException("Room must not be null.");
        }

        VentilationMode mode = room.getVentilationMode();
        if (mode == null) {
            throw new IncompleteRoomAirflowException("Room ventilation mode must be configured.");
        }

        if (mode == VentilationMode.SUPPLY || mode == VentilationMode.EXTRACT) {
            VentilationCriteriaSet criteriaSet = room.getEffectiveCriteriaSet();
            if (criteriaSet == null) {
                throw new IncompleteRoomAirflowException("Room criteria must be configured.");
            }

            AirflowCombinationResult criteriaResult = calculateAirflowForRoomCriteriaSetInLps(room, criteriaSet);

            double airflowLps = resolveRoomCriteriaAirflowInLps(room, criteriaSet, criteriaResult);

            return mode == VentilationMode.SUPPLY
                    ? new RoomAirflowResult(airflowLps, 0.0)
                    : new RoomAirflowResult(0.0, airflowLps);
        }

        if (room.getAirflowBalanceMethod() == AirflowBalanceMethod.PERCENTAGE) {
            VentilationCriteriaSet criteriaSet = room.getEffectiveCriteriaSet();
            if (criteriaSet == null) {
                throw new IncompleteRoomAirflowException("Room criteria must be configured.");
            }

            AirflowCombinationResult criteriaResult = calculateAirflowForRoomCriteriaSetInLps(room, criteriaSet);

            double referenceFlowLps = resolveRoomCriteriaAirflowInLps(room, criteriaSet, criteriaResult);

            AirflowReferenceSide referenceSide = room.getAirflowReferenceSide();
            Double percentage = room.getAirflowPercentage();

            if (referenceSide == null || percentage == null) {
                throw new IncompleteRoomAirflowException(
                        "Both reference side and airflow percentage must be configured.");
            }

            return calculateRoomAirflowResultFromReferenceInLps(
                    referenceFlowLps, percentage, referenceSide);
        }

        if (room.getAirflowBalanceMethod() != AirflowBalanceMethod.FIXED_FLOWS) {
            throw new IncompleteRoomAirflowException(
                    "A supply and extract balance method must be configured.");
        }

        Double supplyLps = room.getFixedSupplyLps();
        Double extractLps = room.getFixedExtractLps();

        if (supplyLps == null || extractLps == null) {
            throw new IncompleteRoomAirflowException(
                    "Both fixed supply and extract flows must be configured.");
        }

        return new RoomAirflowResult(supplyLps, extractLps);
    }

    private double resolveRoomCriteriaAirflowInLps(
            Room room,
            VentilationCriteriaSet criteriaSet,
            AirflowCombinationResult criteriaResult) {
        OptionalDouble totalAirflowLps = criteriaResult.totalAirflowLps();
        if (totalAirflowLps.isPresent()) {
            return totalAirflowLps.getAsDouble();
        }

        if (room.getSelectedCriterionId() == null) {
            throw new IncompleteRoomAirflowException(
                    "Select a criterion before calculating a COMPARE criteria set.");
        }

        for (int index = 0; index < criteriaSet.criteria().size(); index++) {
            if (criteriaSet.criteria().get(index).id().equals(room.getSelectedCriterionId())) {
                return criteriaResult.individualAirflowsLps().get(index);
            }
        }

        throw new IncompleteRoomAirflowException(
                "Selected criterion must belong to the room's effective criteria set.");
    }

    // Calculates each enabled criterion using the Room's saved dimensions and
    // occupancy.
    private AirflowCombinationResult calculateAirflowForRoomCriteriaSetInLps(
            Room room,
            VentilationCriteriaSet criteriaSet) {
        List<Double> airflowResultsLps = new ArrayList<>();

        for (VentilationCriterion criterion : criteriaSet.criteria()) {
            if (criterion instanceof AirFlowPerAreaCriterion areaCriterion) {
                if (room.getAreaM2() == null) {
                    throw new IncompleteRoomAirflowException(
                            "Room area is required for a per-area criterion.");
                }
                airflowResultsLps.add(calculateAirflowFromAreaAndRatePerM2InLps(
                        room.getAreaM2(), areaCriterion.airFlowRateInLpsPerArea()));
            } else if (criterion instanceof AirFlowPerPersonCriterion personCriterion) {
                Integer numberOfPeople = room.getNumberOfPeople();
                if (numberOfPeople == null) {
                    throw new IncompleteRoomAirflowException(
                            "Room occupancy is required for a per-person criterion.");
                }
                airflowResultsLps.add(calculateAirflowInLpsBasedOnOccupancyPerPerson(
                        numberOfPeople, personCriterion.rateLpsPerPerson()));
            } else if (criterion instanceof AirChangesPerHourCriterion achCriterion) {
                airflowResultsLps.add(calculateAirflowFromVolumeAndAirChangesPerHourInLps(
                        room.getVolumeM3(), achCriterion.airChangesPerHour()));
            } else if (criterion instanceof FixedFlowCriterion fixedFlowCriterion) {
                airflowResultsLps.add(fixedFlowCriterion.flowRateLps());
            } else {
                throw new IllegalArgumentException("Unsupported ventilation criterion.");
            }
        }

        return combineAirflowResultsInLps(airflowResultsLps, criteriaSet.combination());
    }

    // Sums supply and extract airflow across the room results provided.
    public RoomAirflowTotals sumsRoomAirflowResultsInLps(List<RoomAirflowResult> rooms) {
        double totalSupplyLps = 0.0;
        double totalExtractLps = 0.0;

        for (RoomAirflowResult room : rooms) {
            totalSupplyLps += room.supplyLps();
            totalExtractLps += room.extractLps();
        }

        return new RoomAirflowTotals(totalSupplyLps, totalExtractLps);
    }

    public RoomAirflowTotals calculateAirflowTotalsForFloorInLps(Floor floor) {
        if (floor == null) {
            throw new IllegalArgumentException("Floor must not be null.");
        }

        return sumsCompleteRoomsInLps(floor.getRooms());
    }

    public RoomAirflowTotals calculateAirflowTotalsForBuildingInLps(Building building) {
        if (building == null) {
            throw new IllegalArgumentException("Building must not be null.");
        }

        return sumsCompleteRoomsInLps(building.getFloors().stream()
                .flatMap(floor -> floor.getRooms().stream())
                .toList());
    }

    public RoomAirflowTotals calculateAirflowTotalsForProjectInLps(Project project) {
        if (project == null) {
            throw new IllegalArgumentException("Project must not be null.");
        }

        return sumsCompleteRoomsInLps(project.getBuildings().stream()
                .flatMap(building -> building.getFloors().stream())
                .flatMap(floor -> floor.getRooms().stream())
                .toList());
    }

    public RoomAirflowTotals calculateAirflowTotalsForVentilationSystemInLps(VentilationSystem system) {
        if (system == null) {
            throw new IllegalArgumentException("Ventilation system must not be null.");
        }

        return sumsCompleteRoomsInLps(system.getIncludedRooms());
    }

    // Sums the rooms that can be calculated and counts the incomplete ones.
    private RoomAirflowTotals sumsCompleteRoomsInLps(List<Room> rooms) {
        List<RoomAirflowResult> completeResults = new java.util.ArrayList<>();
        int incompleteRoomCount = 0;
        for (Room room : rooms) {
            try {
                completeResults.add(calculateRoomAirflowResult(room));
            } catch (IncompleteRoomAirflowException exception) {
                incompleteRoomCount++;
            }
        }

        RoomAirflowTotals sums = sumsRoomAirflowResultsInLps(completeResults);
        return new RoomAirflowTotals(sums.supplyLps(), sums.extractLps(), incompleteRoomCount);
    }

    // Sums airflow results from multiple criteria in liters per second (L/s)
    public double sumsAirflowResultsFromMultipleCriteriaInLps(List<Double> airflowResultsLps) {
        double totalAirflowLps = 0.0;
        for (Double airflowLps : airflowResultsLps) {
            totalAirflowLps += airflowLps;
        }
        return totalAirflowLps;
    }

    public AirflowCombinationResult combineAirflowResultsInLps(
            List<Double> airflowResultsLps,
            CriteriaCombination combination) {
        return switch (combination) {
            case COMPARE -> new AirflowCombinationResult(
                    airflowResultsLps, OptionalDouble.empty());
            case SUM -> new AirflowCombinationResult(
                    airflowResultsLps,
                    OptionalDouble.of(sumsAirflowResultsFromMultipleCriteriaInLps(airflowResultsLps)));
        };
    }

    public AirflowCombinationResult calculateAirflowForCriteriaSetInLps(
            VentilationCriteriaSet criteriaSet,
            double roomAreaM2,
            double roomHeightM,
            int numberOfPeople) {
        List<Double> airflowResultsLps = new ArrayList<>();

        for (VentilationCriterion criterion : criteriaSet.criteria()) {
            if (criterion instanceof AirFlowPerAreaCriterion areaCriterion) {
                airflowResultsLps.add(calculateAirflowFromAreaAndRatePerM2InLps(
                        roomAreaM2, areaCriterion.airFlowRateInLpsPerArea()));

            } else if (criterion instanceof AirFlowPerPersonCriterion personCriterion) {
                airflowResultsLps.add(calculateAirflowInLpsBasedOnOccupancyPerPerson(
                        numberOfPeople, personCriterion.rateLpsPerPerson()));

            } else if (criterion instanceof AirChangesPerHourCriterion achCriterion) {

                airflowResultsLps.add(calculateAirflowFromAreaAndHeightInLps(
                        roomAreaM2, roomHeightM, achCriterion.airChangesPerHour()));

            } else if (criterion instanceof FixedFlowCriterion fixedFlowCriterion) {
                airflowResultsLps.add(fixedFlowCriterion.flowRateLps());

            } else {
                throw new IllegalArgumentException("Unsupported ventilation criterion.");
            }
        }
        return combineAirflowResultsInLps(airflowResultsLps, criteriaSet.combination());

    }

    public AirflowCombinationResult calculateAirflowForCriteriaSetFromVolumeInLps(
            VentilationCriteriaSet criteriaSet,
            double roomVolumeM3) {
        List<Double> airflowResultsLps = new ArrayList<>();

        for (VentilationCriterion criterion : criteriaSet.criteria()) {
            if (criterion instanceof AirChangesPerHourCriterion achCriterion) {
                airflowResultsLps.add(calculateAirflowFromVolumeAndAirChangesPerHourInLps(
                        roomVolumeM3, achCriterion.airChangesPerHour()));

            } else if (criterion instanceof FixedFlowCriterion fixedFlowCriterion) {
                airflowResultsLps.add(fixedFlowCriterion.flowRateLps());

            } else {
                throw new IllegalArgumentException(
                        "Unsupported ventilation criterion for volume-based calculation.");
            }
        }

        return combineAirflowResultsInLps(airflowResultsLps, criteriaSet.combination());
    }

}
