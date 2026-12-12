// Represents a named floor within a Building.
package io.github.shafihi.ventschedule.domain;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "floors")
public class Floor {
    // The database-generated identity for this Floor.
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Stores the floor name.
    @Column(nullable = false)
    private String name;

    // Stores the Building that owns this Floor.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "building_id", nullable = false)
    private Building building;

    // Maps the Rooms owned by this Floor.
    @OneToMany(mappedBy = "floor", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Room> rooms = new ArrayList<>();

    // Allows JPA to create Floor instances when loading them from the database.
    protected Floor() {
    }

    // Creates a floor with a meaningful name.
    public Floor(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Floor name must not be blank.");
        }
        this.name = name;
    }

    // Returns the database-generated Floor ID.
    public Long getId() {
        return id;
    }

    // Renames this floor.
    public void rename(String newName) {
        if (newName == null || newName.isBlank()) {
            throw new IllegalArgumentException("Floor name must not be blank.");
        }
        this.name = newName;
    }

    // Returns the floor name.
    public String getName() {
        return name;
    }

    // Sets the Building that owns this Floor.
    void setBuilding(Building building) {
        this.building = building;
    }

    // Adds a room to this Floor.
    public void addRoom(Room room) {
        if (room == null) {
            throw new IllegalArgumentException("Room must not be null.");
        }
        room.setFloor(this);
        rooms.add(room);
    }

    // Removes a room from this Floor, which deletes it.
    public void removeRoom(Room room) {
        rooms.remove(room);
    }

    // Returns a read-only view of the Floor's rooms.
    public List<Room> getRooms() {
        return List.copyOf(rooms);
    }
}