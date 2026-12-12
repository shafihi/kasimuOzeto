package io.github.shafihi.ventschedule.calculation;

import java.util.List;
import java.util.OptionalDouble;

public record AirflowCombinationResult(List<Double> individualAirflowsLps, OptionalDouble totalAirflowLps) {

    public AirflowCombinationResult {
        individualAirflowsLps = List.copyOf(individualAirflowsLps);
    }

}
