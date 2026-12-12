package io.github.shafihi.ventschedule.calculation;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

public class RoomAirflowResultTest {

    @Test
    void classifiesGreaterSupplyAsPositive() {
        RoomAirflowResult result = new RoomAirflowResult(100.0, 90.0);

        assertEquals(AirflowBalanceStatus.POSITIVE, result.balanceStatus());
    }

    @Test
    void classifiesGreaterExtractAsNegative() {
        RoomAirflowResult result = new RoomAirflowResult(90.0, 100.0);

        assertEquals(AirflowBalanceStatus.NEGATIVE, result.balanceStatus());
    }

    @Test
    void treatsSmallExtractExcessAsBalanced() {
        RoomAirflowResult result = new RoomAirflowResult(100.0, 100.005);

        // A small difference in either direction is within the balance tolerance.
        assertEquals(AirflowBalanceStatus.BALANCED, result.balanceStatus());
    }

}
