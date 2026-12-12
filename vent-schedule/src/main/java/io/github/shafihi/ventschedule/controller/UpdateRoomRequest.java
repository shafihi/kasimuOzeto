package io.github.shafihi.ventschedule.controller;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.AssertTrue;

public record UpdateRoomRequest(
        @NotBlank String name,
        @Positive Double areaM2,
        @Positive Double heightM,
        @Positive Double volumeM3) {
    @AssertTrue(message = "Provide a manual volume or both area and height.")
    public boolean isVolumeDefinitionValid() {
        return volumeM3 != null || (areaM2 != null && heightM != null);
    }
}
