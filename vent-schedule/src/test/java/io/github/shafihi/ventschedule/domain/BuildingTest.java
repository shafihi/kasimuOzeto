package io.github.shafihi.ventschedule.domain;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;

import org.junit.jupiter.api.Test;

public class BuildingTest {

    // Tests that a Building cannot be created with a null name.
    @Test
    void rejectsNullBuildingNameTest() {
        assertThrows(
                IllegalArgumentException.class,
                () -> new Building(null));
    }

    // Tests that a Building cannot be created with a blank name.
    @Test
    void rejectsBlankBuildingNameTest() {
        assertThrows(
                IllegalArgumentException.class,
                () -> new Building("   "));
    }

    // Tests that a null Floor cannot be added to a Building.
    @Test
    void rejectsNullFloorTest() {
        Building building = new Building("Main block");

        assertThrows(
                IllegalArgumentException.class,
                () -> building.addFloor(null));
    }

    // Tests that a valid Floor is stored in a Building.
    @Test
    void addsFloorToBuildingTest() {
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");

        building.addFloor(floor);

        assertEquals(List.of(floor), building.getFloors());
    }

}
