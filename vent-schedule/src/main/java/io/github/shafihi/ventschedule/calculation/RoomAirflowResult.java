package io.github.shafihi.ventschedule.calculation;

public record RoomAirflowResult(double supplyLps, double extractLps) {
    private static final double BALANCED_FLOW_TOLERANCE_LPS = 0.01;

    public AirflowBalanceStatus balanceStatus() {
        double differenceLps = supplyLps - extractLps;

        if (Math.abs(differenceLps) <= BALANCED_FLOW_TOLERANCE_LPS) {
            return AirflowBalanceStatus.BALANCED;
        }

        return differenceLps > 0
                ? AirflowBalanceStatus.POSITIVE
                : AirflowBalanceStatus.NEGATIVE;
    }
}