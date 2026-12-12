// Tests persistence of the Project > Building > Floor > Room hierarchy.
package io.github.shafihi.ventschedule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import java.util.List;
import java.util.UUID;

import io.github.shafihi.ventschedule.calculation.RoomAirflowResult;
import io.github.shafihi.ventschedule.calculation.VentilationCalculator;
import io.github.shafihi.ventschedule.domain.CriteriaCombination;
import io.github.shafihi.ventschedule.domain.FixedFlowCriterion;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaSet;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaTemplate;
import io.github.shafihi.ventschedule.domain.Building;
import io.github.shafihi.ventschedule.domain.Floor;
import io.github.shafihi.ventschedule.domain.Project;
import io.github.shafihi.ventschedule.domain.Room;
import io.github.shafihi.ventschedule.domain.VentilationMode;
import io.github.shafihi.ventschedule.repository.ProjectRepository;
import io.github.shafihi.ventschedule.domain.VentilationSystem;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class ProjectPersistenceTest {

        @Autowired
        private ProjectRepository projectRepository;

        @Autowired
        private EntityManager entityManager;

        // Tests saving and reloading a Project with its complete hierarchy.
        @Test
        void savesAndReloadsProjectHierarchy() {
                Project project = new Project("Hospital");
                Building building = new Building("Main block");
                Floor floor = new Floor("Ground floor");
                Room room = new Room("Reception", 20.0, 3.0);

                floor.addRoom(room);
                building.addFloor(floor);
                project.addBuilding(building);

                Project savedProject = projectRepository.saveAndFlush(project);
                entityManager.clear();

                Project reloadedProject = projectRepository.findById(savedProject.getId())
                                .orElseThrow();

                assertEquals("Hospital", reloadedProject.getName());
                assertEquals("Main block", reloadedProject.getBuildings().get(0).getName());
                assertEquals("Ground floor",
                                reloadedProject.getBuildings().get(0).getFloors().get(0).getName());
                assertEquals("Reception",
                                reloadedProject.getBuildings().get(0).getFloors().get(0)
                                                .getRooms().get(0).getName());
        }

        // Tests saving and reloading a Room's assigned criteria template.
        @Test
        void savesAndReloadsAssignedCriteriaTemplate() {
                Project project = new Project("Hospital");
                Building building = new Building("Main block");
                Floor floor = new Floor("Ground floor");
                Room room = new Room("Bathroom", 8.0, 2.5);

                VentilationCriteriaSet criteriaSet = new VentilationCriteriaSet(
                                List.of(new FixedFlowCriterion(25.0)),
                                CriteriaCombination.SUM);
                room.setCriteriaTemplate(new VentilationCriteriaTemplate("Bathroom", criteriaSet));

                floor.addRoom(room);
                building.addFloor(floor);
                project.addBuilding(building);

                Project savedProject = projectRepository.saveAndFlush(project);
                entityManager.clear();

                Project reloadedProject = projectRepository.findById(savedProject.getId())
                                .orElseThrow();
                Room reloadedRoom = reloadedProject.getBuildings().get(0)
                                .getFloors().get(0)
                                .getRooms().get(0);

                assertNotNull(reloadedRoom.getCriteriaTemplate());
                assertEquals("Bathroom", reloadedRoom.getCriteriaTemplate().name());

                FixedFlowCriterion savedCriterion = assertInstanceOf(
                                FixedFlowCriterion.class,
                                reloadedRoom.getCriteriaTemplate().criteriaSet().criteria().get(0));
                assertEquals(25.0, savedCriterion.flowRateLps(), 0.0001);
        }

        // Tests that a saved room override survives reload and takes precedence over
        // its template.
        @Test
        void savesAndReloadsRoomCriteriaOverride() {
                Project project = new Project("Hospital");
                Building building = new Building("Main block");
                Floor floor = new Floor("Ground floor");
                Room room = new Room("Bathroom", 8.0, 2.5);

                VentilationCriteriaSet templateCriteria = new VentilationCriteriaSet(
                                List.of(new FixedFlowCriterion(25.0)),
                                CriteriaCombination.SUM);
                VentilationCriteriaSet overrideCriteria = new VentilationCriteriaSet(
                                List.of(new FixedFlowCriterion(40.0)),
                                CriteriaCombination.SUM);

                room.setCriteriaTemplate(
                                new VentilationCriteriaTemplate("Bathroom", templateCriteria));
                room.setCriteriaSetOverride(overrideCriteria);

                floor.addRoom(room);
                building.addFloor(floor);
                project.addBuilding(building);

                Project savedProject = projectRepository.saveAndFlush(project);
                entityManager.clear();

                Project reloadedProject = projectRepository.findById(savedProject.getId())
                                .orElseThrow();
                Room reloadedRoom = reloadedProject.getBuildings().get(0)
                                .getFloors().get(0)
                                .getRooms().get(0);

                assertNotNull(reloadedRoom.getCriteriaSetOverride());

                FixedFlowCriterion savedOverride = assertInstanceOf(
                                FixedFlowCriterion.class,
                                reloadedRoom.getCriteriaSetOverride().criteria().get(0));
                assertEquals(40.0, savedOverride.flowRateLps(), 0.0001);

                FixedFlowCriterion effectiveCriterion = assertInstanceOf(
                                FixedFlowCriterion.class,
                                reloadedRoom.getEffectiveCriteriaSet().criteria().get(0));
                assertEquals(40.0, effectiveCriterion.flowRateLps(), 0.0001);
        }

        // Tests a room's selected COMPARE criterion and its ID survive reload.
        @Test
        void savesAndReloadsSelectedCompareCriterion() {
                Project project = new Project("Hospital");
                Building building = new Building("Main block");
                Floor floor = new Floor("Ground floor");
                Room room = new Room("Reception", 20.0, 3.0);
                VentilationCriteriaSet compareCriteria = new VentilationCriteriaSet(
                                List.of(
                                                new FixedFlowCriterion(40.0),
                                                new FixedFlowCriterion(80.0)),
                                CriteriaCombination.COMPARE);
                UUID selectedCriterionId = compareCriteria.criteria().get(1).id();

                room.setVentilationMode(VentilationMode.SUPPLY);
                room.setCriteriaSetOverride(compareCriteria);
                room.setSelectedCriterionId(selectedCriterionId);

                floor.addRoom(room);
                building.addFloor(floor);
                project.addBuilding(building);

                Project savedProject = projectRepository.saveAndFlush(project);
                entityManager.clear();

                Project reloadedProject = projectRepository.findById(savedProject.getId())
                                .orElseThrow();
                Room reloadedRoom = reloadedProject.getBuildings().get(0)
                                .getFloors().get(0)
                                .getRooms().get(0);

                assertEquals(selectedCriterionId, reloadedRoom.getSelectedCriterionId());
                assertEquals(
                                selectedCriterionId,
                                reloadedRoom.getEffectiveCriteriaSet().criteria().get(1).id());

                RoomAirflowResult result =
                                new VentilationCalculator().calculateRoomAirflowResult(reloadedRoom);
                assertEquals(80.0, result.supplyLps(), 0.0001);
                assertEquals(0.0, result.extractLps(), 0.0001);
        }

        // Tests a project-owned system retaining room memberships across floors.
        @Test
        void savesAndReloadsVentilationSystemWithRoomsAcrossFloors() {
                Project project = new Project("Hospital");
                Building building = new Building("Main block");
                Floor groundFloor = new Floor("Ground floor");
                Floor firstFloor = new Floor("First floor");
                Room reception = new Room("Reception", 20.0, 3.0);
                Room office = new Room("Office", 15.0, 2.8);

                groundFloor.addRoom(reception);
                firstFloor.addRoom(office);
                building.addFloor(groundFloor);
                building.addFloor(firstFloor);
                project.addBuilding(building);

                VentilationSystem system = new VentilationSystem("AHU-1");
                system.addRoom(reception);
                system.addRoom(office);
                project.addVentilationSystem(system);

                Project savedProject = projectRepository.saveAndFlush(project);
                entityManager.clear();

                Project reloadedProject = projectRepository.findById(savedProject.getId())
                                .orElseThrow();
                VentilationSystem reloadedSystem = reloadedProject.getVentilationSystems().get(0);

                assertEquals("AHU-1", reloadedSystem.getName());
                assertEquals(2, reloadedSystem.getRooms().size());
                assertTrue(reloadedSystem.getRooms().stream()
                                .anyMatch(room -> room.getName().equals("Reception")));
                assertTrue(reloadedSystem.getRooms().stream()
                                .anyMatch(room -> room.getName().equals("Office")));
        }

        // Tests a ventilation system retaining a whole-floor membership after reload.
        @Test
        void savesAndReloadsVentilationSystemWithFloorMembership() {
                Project project = new Project("Hospital");
                Building building = new Building("Main block");
                Floor floor = new Floor("Ground floor");
                Room reception = new Room("Reception", 20.0, 3.0);

                floor.addRoom(reception);
                building.addFloor(floor);
                project.addBuilding(building);

                VentilationSystem system = new VentilationSystem("AHU-2");
                system.addFloor(floor);
                project.addVentilationSystem(system);

                Project savedProject = projectRepository.saveAndFlush(project);
                entityManager.clear();

                Project reloadedProject = projectRepository.findById(savedProject.getId())
                                .orElseThrow();
                VentilationSystem reloadedSystem = reloadedProject.getVentilationSystems().get(0);

                assertEquals(1, reloadedSystem.getFloors().size());
                assertEquals("Ground floor",
                                reloadedSystem.getFloors().get(0).getName());
        }

        // Tests a ventilation system retaining a whole-building membership after
        // reload.
        @Test
        void savesAndReloadsVentilationSystemWithBuildingMembership() {
                Project project = new Project("Hospital");
                Building building = new Building("Main block");
                Floor floor = new Floor("Ground floor");
                Room reception = new Room("Reception", 20.0, 3.0);

                floor.addRoom(reception);
                building.addFloor(floor);
                project.addBuilding(building);

                VentilationSystem system = new VentilationSystem("AHU-3");
                system.addBuilding(building);
                project.addVentilationSystem(system);

                Project savedProject = projectRepository.saveAndFlush(project);
                entityManager.clear();

                Project reloadedProject = projectRepository.findById(savedProject.getId())
                                .orElseThrow();
                VentilationSystem reloadedSystem = reloadedProject.getVentilationSystems().get(0);

                assertEquals(1, reloadedSystem.getBuildings().size());
                assertEquals("Main block",
                                reloadedSystem.getBuildings().get(0).getName());
        }
}