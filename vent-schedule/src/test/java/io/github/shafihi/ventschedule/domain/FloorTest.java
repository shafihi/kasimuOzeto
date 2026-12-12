// Tests the validation and behavior of Floor domain objects.
package io.github.shafihi.ventschedule.domain;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;

import org.junit.jupiter.api.Test;

public class FloorTest {

    // Tests that a Floor cannot be created with a null name.
    @Test
    void rejectsNullFloorNameTest() {
        assertThrows(
                IllegalArgumentException.class,
                () -> new Floor(null));
    }

    // Tests that a Floor cannot be created with a blank name.
    @Test
    void rejectsBlankFloorNameTest() {
        assertThrows(
                IllegalArgumentException.class,
                () -> new Floor("   "));
    }

    // Tests that a null Room cannot be added to a Floor.
    @Test
    void rejectsNullRoomTest() {
        Floor floor = new Floor("Ground floor");

        assertThrows(
                IllegalArgumentException.class,
                () -> floor.addRoom(null));
    }

    // Tests that a valid Room is stored in a Floor.
    @Test
    void addsRoomToFloorTest() {
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Reception", 20.0, 3.0);

        floor.addRoom(room);

        assertEquals(List.of(room), floor.getRooms());
    }
}
