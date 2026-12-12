// Represents a named ventilation system within a Project.
package io.github.shafihi.ventschedule.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.util.ArrayList;
import java.util.List;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "ventilation_systems")
public class VentilationSystem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @ManyToMany
    @JoinTable(name = "ventilation_system_rooms", joinColumns = @JoinColumn(name = "ventilation_system_id"), inverseJoinColumns = @JoinColumn(name = "room_id"))
    private List<Room> rooms = new ArrayList<>();

    @ManyToMany
    @JoinTable(name = "ventilation_system_floors", joinColumns = @JoinColumn(name = "ventilation_system_id"), inverseJoinColumns = @JoinColumn(name = "floor_id"))
    private List<Floor> floors = new ArrayList<>();

    @ManyToMany
    @JoinTable(name = "ventilation_system_buildings", joinColumns = @JoinColumn(name = "ventilation_system_id"), inverseJoinColumns = @JoinColumn(name = "building_id"))
    private List<Building> buildings = new ArrayList<>();

    // Allows JPA to create system instances when loading them.
    protected VentilationSystem() {
    }

    // Creates a named ventilation system.
    public VentilationSystem(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Ventilation system name must not be blank.");
        }
        this.name = name;
    }

    // Returns the database-generated ID.
    public Long getId() {
        return id;
    }

    // Renames this ventilation system.
    public void rename(String newName) {
        if (newName == null || newName.isBlank()) {
            throw new IllegalArgumentException("Ventilation system name must not be blank.");
        }
        this.name = newName;
    }

    // Returns the system name.
    public String getName() {
        return name;
    }

    // Adds a room directly to this system.
    public void addRoom(Room room) {
        if (room == null) {
            throw new IllegalArgumentException("Room must not be null.");
        }
        if (!rooms.contains(room)) {
            rooms.add(room);
        }
    }

    // Removes a directly assigned room from this system.
    public void removeRoom(Room room) {
        rooms.remove(room);
    }

    // Returns a read-only view of the directly assigned rooms.
    public List<Room> getRooms() {
        return List.copyOf(rooms);
    }

    // Adds a whole floor to this system.
    public void addFloor(Floor floor) {
        if (floor == null) {
            throw new IllegalArgumentException("Floor must not be null.");
        }
        if (!floors.contains(floor)) {
            floors.add(floor);
        }
    }

    // Removes a directly assigned floor from this system.
    public void removeFloor(Floor floor) {
        floors.remove(floor);
    }

    // Returns a read-only view of the directly assigned floors.
    public List<Floor> getFloors() {
        return List.copyOf(floors);
    }

    // Adds a whole building to this system.
    public void addBuilding(Building building) {
        if (building == null) {
            throw new IllegalArgumentException("Building must not be null.");
        }
        if (!buildings.contains(building)) {
            buildings.add(building);
        }
    }

    // Removes a directly assigned building from this system.
    public void removeBuilding(Building building) {
        buildings.remove(building);
    }

    // Returns a read-only view of the directly assigned buildings.
    public List<Building> getBuildings() {
        return List.copyOf(buildings);
    }

    // Returns unique rooms included directly or through assigned floors/buildings.
    public List<Room> getIncludedRooms() {
        Set<Room> includedRooms = new LinkedHashSet<>(rooms);

        for (Floor floor : floors) {
            includedRooms.addAll(floor.getRooms());
        }

        for (Building building : buildings) {
            for (Floor floor : building.getFloors()) {
                includedRooms.addAll(floor.getRooms());
            }
        }

        return List.copyOf(includedRooms);
    }

    // Sets the Project that owns this system.
    void setProject(Project project) {
        this.project = project;
    }
}