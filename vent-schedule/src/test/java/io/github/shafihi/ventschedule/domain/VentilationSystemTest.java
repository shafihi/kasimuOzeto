// Tests ventilation-system room membership behavior.
package io.github.shafihi.ventschedule.domain;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;

class VentilationSystemTest {

    // Tests that overlapping room, floor, and building memberships count rooms
    // once.
    @Test
    void includesEachRoomOnlyOnceAcrossMembershipTypes() {
        Building building = new Building("Main block");
        Floor groundFloor = new Floor("Ground floor");
        Floor firstFloor = new Floor("First floor");
        Room reception = new Room("Reception", 20.0, 3.0);
        Room office = new Room("Office", 15.0, 2.8);
        Room meetingRoom = new Room("Meeting room", 18.0, 2.8);

        groundFloor.addRoom(reception);
        firstFloor.addRoom(office);
        firstFloor.addRoom(meetingRoom);
        building.addFloor(groundFloor);
        building.addFloor(firstFloor);

        VentilationSystem system = new VentilationSystem("AHU-1");
        system.addRoom(reception);
        system.addFloor(groundFloor);
        system.addBuilding(building);

        List<Room> includedRooms = system.getIncludedRooms();

        assertEquals(3, includedRooms.size());
        assertTrue(includedRooms.contains(reception));
        assertTrue(includedRooms.contains(office));
        assertTrue(includedRooms.contains(meetingRoom));
    }
}