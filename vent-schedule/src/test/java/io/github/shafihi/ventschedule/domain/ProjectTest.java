package io.github.shafihi.ventschedule.domain;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;

import org.junit.jupiter.api.Test;

public class ProjectTest {

    // Tests that a Project must have a meaningful name.
    @Test
    void rejectsBlankProjectNameTest() {
        assertThrows(
                IllegalArgumentException.class,
                () -> new Project("   "));
    }

    // Tests that a Project cannot be created with a null name.
    @Test
    void rejectsNullProjectNameTest() {
        assertThrows(
                IllegalArgumentException.class,
                () -> new Project(null));
    }

    // Tests that a Project can be created with a meaningful name.
    @Test
    void acceptsValidProjectNameTest() {
        Project project = new Project("Hospital ventilation");

        assertEquals("Hospital ventilation", project.getName());
    }

    // Tests that a null Building cannot be added to a Project.
    @Test
    void rejectsNullBuildingTest() {
        Project project = new Project("Hospital");

        assertThrows(
                IllegalArgumentException.class,
                () -> project.addBuilding(null));
    }

    // Tests that a valid Building is stored in a Project.
    @Test
    void addsBuildingToProjectTest() {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");

        project.addBuilding(building);

        assertEquals(List.of(building), project.getBuildings());
    }

}
