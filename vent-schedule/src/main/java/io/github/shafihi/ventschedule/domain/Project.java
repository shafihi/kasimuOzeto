// Represents a named ventilation project.
package io.github.shafihi.ventschedule.domain;

import java.util.ArrayList;
import java.util.List;
import jakarta.persistence.CascadeType;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

@Entity
@Table(name = "projects")
public class Project {

    // The database-generated identity for this Project.
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // The user who owns this record; only they can see or change it.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private AppUser owner;

    // Stores the project name in the projects table.
    @Column(nullable = false)
    private String name;

    // Archived projects are hidden from the main project list but keep their data.
    @Column(nullable = false)
    private boolean archived;

    // Maps the buildings owned by this Project.
    @OneToMany(mappedBy = "project", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Building> buildings = new ArrayList<>();

    // Maps the ventilation systems owned by this Project.
    @OneToMany(mappedBy = "project", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<VentilationSystem> ventilationSystems = new ArrayList<>();

    // Allows JPA to create Project instances when loading them from the database.
    protected Project() {
    }

    // Creates a project with a meaningful name.
    public Project(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Project name must not be blank.");
        }
        this.name = name;
    }

    public AppUser getOwner() {
        return owner;
    }

    public void setOwner(AppUser owner) {
        this.owner = owner;
    }

    // Returns the database-generated Project ID.
    public Long getId() {
        return id;
    }

    // Renames this project.
    public void rename(String newName) {
        if (newName == null || newName.isBlank()) {
            throw new IllegalArgumentException("Project name must not be blank.");
        }
        this.name = newName;
    }

    // Returns the project name.
    public String getName() {
        return name;
    }

    public boolean isArchived() {
        return archived;
    }

    public void setArchived(boolean archived) {
        this.archived = archived;
    }

    // Adds a building to this Project.
    public void addBuilding(Building building) {
        if (building == null) {
            throw new IllegalArgumentException("Building must not be null.");
        }
        building.setProject(this);
        buildings.add(building);
    }

    // Removes a building, and everything inside it, from this Project.
    public void removeBuilding(Building building) {
        buildings.remove(building);
    }

    // Adds a ventilation system to this Project.
    public void addVentilationSystem(VentilationSystem ventilationSystem) {
        if (ventilationSystem == null) {
            throw new IllegalArgumentException("Ventilation system must not be null.");
        }
        ventilationSystem.setProject(this);
        ventilationSystems.add(ventilationSystem);
    }

    // Removes a ventilation system; the rooms it referenced are untouched.
    public void removeVentilationSystem(VentilationSystem ventilationSystem) {
        ventilationSystems.remove(ventilationSystem);
    }

    // Returns a read-only view of the Project's buildings.
    public List<Building> getBuildings() {
        return List.copyOf(buildings);
    }

    // Returns a read-only view of the Project's ventilation systems.
    public List<VentilationSystem> getVentilationSystems() {
        return List.copyOf(ventilationSystems);
    }
}