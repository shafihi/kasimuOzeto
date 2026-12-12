package io.github.shafihi.ventschedule.calculation;

public record RoomAirflowAssessment(
        Status status, Double supplyLps, Double extractLps, String message) {
    public enum Status { READY, INCOMPLETE }

    public static RoomAirflowAssessment ready(RoomAirflowResult result) {
        return new RoomAirflowAssessment(Status.READY, result.supplyLps(), result.extractLps(), null);
    }

    public static RoomAirflowAssessment incomplete(String message) {
        return new RoomAirflowAssessment(Status.INCOMPLETE, null, null, message);
    }
}
