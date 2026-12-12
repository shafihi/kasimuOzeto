package io.github.shafihi.ventschedule.controller;

import java.math.BigDecimal;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record SetRoomOccupancyRequest(
        @NotNull @Positive @Max(Integer.MAX_VALUE) BigDecimal numberOfPeople) {
    @AssertTrue(message = "Number of people must be a whole number.")
    public boolean isWholeNumber() {
        return numberOfPeople == null || numberOfPeople.stripTrailingZeros().scale() <= 0;
    }
}
