// Holds the combined supply and extract airflow for the complete rooms in a
// collection, and how many incomplete rooms were left out.
package io.github.shafihi.ventschedule.calculation;

public record RoomAirflowTotals(double supplyLps, double extractLps, int incompleteRoomCount) {
    public RoomAirflowTotals(double supplyLps, double extractLps) {
        this(supplyLps, extractLps, 0);
    }
}
