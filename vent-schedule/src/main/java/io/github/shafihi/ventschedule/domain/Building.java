// Represents a named building within a Project.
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
@Table(name = "buildings")
public class Building {
    // The database-generated identity for this Building.
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Stores the building name.
    @Column(nullable = false)
    private String name;

    // Maps the Project that owns this Building.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    // Maps the floors owned by this Building.
    @OneToMany(mappedBy = "building", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Floor> floors = new ArrayList<>();

    // Allows JPA to create Building instances when loading them from the database.
    protected Building() {
    }

    // Creates a building with a meaningful name.
    public Building(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Building name must not be blank.");
        }
        this.name = name;
    }

    // Adds a floor to this Building.
    public void addFloor(Floor floor) {
        if (floor == null) {
            throw new IllegalArgumentException("Floor must not be null.");
        }
        floor.setBuilding(this);
        floors.add(floor);
    }

    // Removes a floor, and its rooms, from this Building.
    public void removeFloor(Floor floor) {
        floors.remove(floor);
    }

    // Returns the database-generated Building ID.
    public Long getId() {
        return id;
    }

    // Renames this building.
    public void rename(String newName) {
        if (newName == null || newName.isBlank()) {
            throw new IllegalArgumentException("Building name must not be blank.");
        }
        this.name = newName;
    }

    // Returns the building name.
    public String getName() {
        return name;
    }

    // Sets the owning Project for this Building.
    void setProject(Project project) {
        this.project = project;
    }

    // Returns a read-only view of the Building's floors.
    public List<Floor> getFloors() {
        return List.copyOf(floors);
    }

}