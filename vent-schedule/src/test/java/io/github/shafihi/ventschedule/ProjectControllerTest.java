package io.github.shafihi.ventschedule;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.hamcrest.Matchers.contains;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import io.github.shafihi.ventschedule.domain.Project;
import io.github.shafihi.ventschedule.repository.ProjectRepository;
import io.github.shafihi.ventschedule.domain.Building;
import io.github.shafihi.ventschedule.domain.Floor;
import io.github.shafihi.ventschedule.domain.Room;
import io.github.shafihi.ventschedule.domain.CriteriaCombination;
import io.github.shafihi.ventschedule.domain.FixedFlowCriterion;
import io.github.shafihi.ventschedule.domain.AirFlowPerAreaCriterion;
import io.github.shafihi.ventschedule.domain.AirFlowPerPersonCriterion;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaSet;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaTemplate;
import io.github.shafihi.ventschedule.domain.AirflowBalanceMethod;
import io.github.shafihi.ventschedule.domain.AirflowReferenceSide;
import io.github.shafihi.ventschedule.domain.VentilationMode;
import io.github.shafihi.ventschedule.domain.VentilationSystem;
import io.github.shafihi.ventschedule.calculation.RoomAirflowResult;
import io.github.shafihi.ventschedule.calculation.VentilationCalculator;

import jakarta.persistence.EntityManager;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class ProjectControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private EntityManager entityManager;

    @Test
    void rejectsDuplicateProjectName() throws Exception {
        projectRepository.saveAndFlush(new Project("Hospital"));
        mockMvc.perform(post("/api/projects")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":" hospital "}
                        """))
                .andExpect(status().isConflict());
    }

    @Test
    void rejectsDuplicateBuildingNameWithinProject() throws Exception {
        Project project = new Project("Hospital");
        project.addBuilding(new Building("Main block"));
        projectRepository.saveAndFlush(project);
        mockMvc.perform(post("/api/projects/{projectId}/buildings", project.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":" MAIN BLOCK "}
                        """))
                .andExpect(status().isConflict());
    }

    @Test
    void rejectsDuplicateFloorNameWithinBuilding() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        building.addFloor(new Floor("Ground"));
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);
        mockMvc.perform(post("/api/projects/{projectId}/buildings/{buildingId}/floors", project.getId(), building.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":" ground "}
                        """))
                .andExpect(status().isConflict());
    }

    @Test
    void rejectsDuplicateVentilationSystemNameWithinProject() throws Exception {
        Project project = new Project("Hospital");
        project.addVentilationSystem(new VentilationSystem("Supply"));
        projectRepository.saveAndFlush(project);
        mockMvc.perform(post("/api/projects/{projectId}/ventilation-systems", project.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":" supply "}
                        """))
                .andExpect(status().isConflict());
    }

    @Test
    void rejectsRenamingRoomToExistingNameOnFloor() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground");
        floor.addRoom(new Room("Office", 20, 3));
        Room room = new Room("Reception", 20, 3);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);
        mockMvc.perform(put("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}",
                project.getId(), building.getId(), floor.getId(), room.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":" OFFICE ","areaM2":20,"heightM":3}
                        """))
                .andExpect(status().isConflict());
    }

    @Test
    void roomNamesMayRepeatOnDifferentFloorsButNotWithinOneFloor() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor first = new Floor("First");
        Floor second = new Floor("Second");
        first.addRoom(new Room("Office", 20, 3));
        building.addFloor(first);
        building.addFloor(second);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(post("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms",
                project.getId(), building.getId(), second.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"office","areaM2":20,"heightM":3}
                        """))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms",
                project.getId(), building.getId(), first.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":" OFFICE ","areaM2":20,"heightM":3}
                        """))
                .andExpect(status().isConflict());
    }

    @Test
    void clearsRoomCriteriaOverrideAndRestoresTemplate() throws Exception {
        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate("Bathroom",
                new VentilationCriteriaSet(List.of(new FixedFlowCriterion(30)), CriteriaCombination.SUM));
        entityManager.persist(template);
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Reception", 20, 3);
        room.setCriteriaTemplate(template);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(60)), CriteriaCombination.SUM));
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(delete("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/criteria-override",
                project.getId(), building.getId(), floor.getId(), room.getId()))
                .andExpect(status().isNoContent());
        entityManager.flush();
        entityManager.clear();

        Room reloaded = projectRepository.findById(project.getId()).orElseThrow()
                .getBuildings().get(0).getFloors().get(0).getRooms().get(0);
        org.junit.jupiter.api.Assertions.assertNull(reloaded.getCriteriaSetOverride());
        assertEquals("Bathroom", reloaded.getCriteriaTemplate().name());
        assertEquals(30, ((FixedFlowCriterion) reloaded.getEffectiveCriteriaSet().criteria().get(0)).flowRateLps());
    }

    @Test
    void createsProject() throws Exception {
        mockMvc.perform(post("/api/projects")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"Hospital"}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("Hospital"));
    }

    @Test
    void rejectsBlankProjectName() throws Exception {
        mockMvc.perform(post("/api/projects")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"   "}
                        """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void listsProjects() throws Exception {
        mockMvc.perform(post("/api/projects")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"Project list test"}
                        """))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/projects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.name == 'Project list test')]").exists());
    }

    @Test
    void archivesAndRestoresProjects() throws Exception {
        Project project = projectRepository.saveAndFlush(new Project("Archive me"));
        String archivedName = "$[?(@.name == 'Archive me')]";

        mockMvc.perform(put("/api/projects/{id}/archive", project.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/projects"))
                .andExpect(jsonPath(archivedName).doesNotExist());
        mockMvc.perform(get("/api/projects").param("archived", "true"))
                .andExpect(jsonPath(archivedName).exists());

        mockMvc.perform(put("/api/projects/{id}/restore", project.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/projects"))
                .andExpect(jsonPath(archivedName).exists());
        mockMvc.perform(get("/api/projects").param("archived", "true"))
                .andExpect(jsonPath(archivedName).doesNotExist());
    }

    @Test
    void returnsNotFoundWhenArchivingOrRestoringAnUnknownProject() throws Exception {
        mockMvc.perform(put("/api/projects/{id}/archive", 999999))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/api/projects/{id}/restore", 999999))
                .andExpect(status().isNotFound());
    }

    @Test
    void retrievesProjectById() throws Exception {
        Project project = projectRepository.saveAndFlush(new Project("Hospital"));

        mockMvc.perform(get("/api/projects/{id}", project.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(project.getId()))
                .andExpect(jsonPath("$.name").value("Hospital"));
    }

    @Test
    void createsBuildingWithinProject() throws Exception {
        Project project = projectRepository.saveAndFlush(new Project("Hospital"));

        mockMvc.perform(post("/api/projects/{projectId}/buildings", project.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"Main block"}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("Main block"));

        entityManager.flush();
        entityManager.clear();

        Project reloadedProject = projectRepository.findById(project.getId())
                .orElseThrow();
        assertEquals(1, reloadedProject.getBuildings().size());
        assertEquals("Main block", reloadedProject.getBuildings().get(0).getName());
    }

    @Test
    void createsFloorWithinBuilding() throws Exception {
        Project project = new Project("Hospital");
        project.addBuilding(new Building("Main block"));
        Project savedProject = projectRepository.saveAndFlush(project);
        Long buildingId = savedProject.getBuildings().get(0).getId();

        mockMvc.perform(post(
                "/api/projects/{projectId}/buildings/{buildingId}/floors",
                savedProject.getId(), buildingId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"Ground floor"}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("Ground floor"));

        entityManager.flush();
        entityManager.clear();

        Project reloadedProject = projectRepository.findById(savedProject.getId())
                .orElseThrow();
        assertEquals(1, reloadedProject.getBuildings().get(0).getFloors().size());
        assertEquals("Ground floor",
                reloadedProject.getBuildings().get(0).getFloors().get(0).getName());
    }

    @Test
    void createsRoomWithinFloor() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        building.addFloor(new Floor("Ground floor"));
        project.addBuilding(building);

        Project savedProject = projectRepository.saveAndFlush(project);
        Long buildingId = savedProject.getBuildings().get(0).getId();
        Long floorId = savedProject.getBuildings().get(0).getFloors().get(0).getId();

        mockMvc.perform(post(
                "/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms",
                savedProject.getId(), buildingId, floorId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"Reception","areaM2":20.0,"heightM":3.0}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("Reception"))
                .andExpect(jsonPath("$.volumeM3").value(60.0));

        entityManager.flush();
        entityManager.clear();

        Project reloadedProject = projectRepository.findById(savedProject.getId())
                .orElseThrow();
        var rooms = reloadedProject.getBuildings().get(0).getFloors().get(0).getRooms();
        assertEquals(1, rooms.size());
        assertEquals("Reception", rooms.get(0).getName());
        assertEquals(20.0, rooms.get(0).getAreaM2(), 0.0001);
        assertEquals(3.0, rooms.get(0).getHeightM(), 0.0001);
    }

    @Test
    void createsAndReloadsRoomWithOnlyManualVolume() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        building.addFloor(floor);
        project.addBuilding(building);
        Project saved = projectRepository.saveAndFlush(project);

        mockMvc.perform(post("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms",
                saved.getId(), building.getId(), floor.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"Reception","volumeM3":45}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.volumeM3").value(45))
                .andExpect(jsonPath("$.volumeOverridden").value(true));

        entityManager.flush();
        entityManager.clear();

        mockMvc.perform(get("/api/projects/{id}", saved.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[0].volumeM3").value(45))
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[0].volumeOverridden").value(true));
        Room room = projectRepository.findById(saved.getId()).orElseThrow()
                .getBuildings().get(0).getFloors().get(0).getRooms().get(0);
        org.junit.jupiter.api.Assertions.assertNull(room.getAreaM2());
        org.junit.jupiter.api.Assertions.assertNull(room.getHeightM());

        mockMvc.perform(put("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}",
                saved.getId(), building.getId(), floor.getId(), room.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"Waiting room","volumeM3":50}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Waiting room"))
                .andExpect(jsonPath("$.volumeM3").value(50));

        mockMvc.perform(put("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}",
                saved.getId(), building.getId(), floor.getId(), room.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"Reception"}
                        """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}",
                saved.getId(), building.getId(), floor.getId(), room.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"Reception","areaM2":20,"heightM":3}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.volumeM3").value(60))
                .andExpect(jsonPath("$.volumeOverridden").value(false));
    }

    @Test
    void retrievesProjectWithNestedHierarchy() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        floor.addRoom(new Room("Reception", 20.0, 3.0));
        building.addFloor(floor);
        project.addBuilding(building);

        Project savedProject = projectRepository.saveAndFlush(project);

        mockMvc.perform(get("/api/projects/{id}", savedProject.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.buildings[0].name").value("Main block"))
                .andExpect(jsonPath("$.buildings[0].floors[0].name").value("Ground floor"))
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[0].name").value("Reception"))
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[0].areaM2").value(20.0))
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[0].heightM").value(3.0));
    }

    @Test
    void retrievesActualRoomVolumesInProjectHierarchy() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room calculatedRoom = new Room("Reception", 20.0, 3.0);
        Room overriddenRoom = new Room("Ward", 20.0, 3.0);
        overriddenRoom.setVolumeM3(45.0);
        floor.addRoom(calculatedRoom);
        floor.addRoom(overriddenRoom);
        building.addFloor(floor);
        project.addBuilding(building);

        Long projectId = projectRepository.saveAndFlush(project).getId();
        entityManager.clear();

        mockMvc.perform(get("/api/projects/{id}", projectId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[?(@.name == 'Reception')].volumeM3")
                        .value(contains(60.0)))
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[?(@.name == 'Ward')].volumeM3")
                        .value(contains(45.0)))
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[?(@.name == 'Reception')].volumeOverridden")
                        .value(contains(false)))
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[?(@.name == 'Ward')].volumeOverridden")
                        .value(contains(true)));
    }

    @Test
    void updatesRoomDetailsWhileKeepingSubmittedVolumeOverride() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVolumeM3(45.0);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);

        Project savedProject = projectRepository.saveAndFlush(project);
        Long projectId = savedProject.getId();
        Long buildingId = savedProject.getBuildings().get(0).getId();
        Long floorId = savedProject.getBuildings().get(0).getFloors().get(0).getId();
        Long roomId = savedProject.getBuildings().get(0).getFloors().get(0).getRooms().get(0).getId();

        mockMvc.perform(put(
                "/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}",
                projectId, buildingId, floorId, roomId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"Waiting room","areaM2":25.0,"heightM":4.0,"volumeM3":45.0}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Waiting room"))
                .andExpect(jsonPath("$.areaM2").value(25.0))
                .andExpect(jsonPath("$.heightM").value(4.0))
                .andExpect(jsonPath("$.volumeM3").value(45.0));

        entityManager.flush();
        entityManager.clear();

        Room reloadedRoom = projectRepository.findById(projectId).orElseThrow()
                .getBuildings().get(0).getFloors().get(0).getRooms().get(0);
        assertEquals("Waiting room", reloadedRoom.getName());
        assertEquals(25.0, reloadedRoom.getAreaM2(), 0.0001);
        assertEquals(4.0, reloadedRoom.getHeightM(), 0.0001);
        assertEquals(45.0, reloadedRoom.getVolumeM3(), 0.0001);
    }

    @Test
    void recalculatesRoomVolumeAfterUpdatingDimensions() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        floor.addRoom(new Room("Reception", 20.0, 3.0));
        building.addFloor(floor);
        project.addBuilding(building);

        Project savedProject = projectRepository.saveAndFlush(project);
        Long projectId = savedProject.getId();
        Long buildingId = savedProject.getBuildings().get(0).getId();
        Long floorId = savedProject.getBuildings().get(0).getFloors().get(0).getId();
        Long roomId = savedProject.getBuildings().get(0).getFloors().get(0).getRooms().get(0).getId();

        mockMvc.perform(put(
                "/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}",
                projectId, buildingId, floorId, roomId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"Reception","areaM2":25.0,"heightM":4.0}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.volumeM3").value(100.0));

        entityManager.flush();
        entityManager.clear();

        mockMvc.perform(get("/api/projects/{id}", projectId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[0].volumeM3").value(100.0));
    }

    @Test
    void setsVolumeOverrideWhenUpdatingRoom() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        floor.addRoom(new Room("Reception", 20.0, 3.0));
        building.addFloor(floor);
        project.addBuilding(building);

        Project savedProject = projectRepository.saveAndFlush(project);
        Long projectId = savedProject.getId();
        Long buildingId = savedProject.getBuildings().get(0).getId();
        Long floorId = savedProject.getBuildings().get(0).getFloors().get(0).getId();
        Long roomId = savedProject.getBuildings().get(0).getFloors().get(0).getRooms().get(0).getId();

        mockMvc.perform(put(
                "/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}",
                projectId, buildingId, floorId, roomId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"Reception","areaM2":20.0,"heightM":3.0,"volumeM3":45.0}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.volumeM3").value(45.0));

        entityManager.flush();
        entityManager.clear();

        Room reloadedRoom = projectRepository.findById(projectId).orElseThrow()
                .getBuildings().get(0).getFloors().get(0).getRooms().get(0);
        assertEquals(45.0, reloadedRoom.getVolumeM3(), 0.0001);
    }

    @Test
    void clearsVolumeOverrideWhenUpdateOmitsVolume() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Reception", 20.0, 3.0);
        room.setVolumeM3(45.0);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);

        Project savedProject = projectRepository.saveAndFlush(project);
        Long projectId = savedProject.getId();
        Long buildingId = savedProject.getBuildings().get(0).getId();
        Long floorId = savedProject.getBuildings().get(0).getFloors().get(0).getId();
        Long roomId = savedProject.getBuildings().get(0).getFloors().get(0).getRooms().get(0).getId();

        mockMvc.perform(put(
                "/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}",
                projectId, buildingId, floorId, roomId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"Reception","areaM2":20.0,"heightM":3.0}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.volumeM3").value(60.0));

        entityManager.flush();
        entityManager.clear();

        Room reloadedRoom = projectRepository.findById(projectId).orElseThrow()
                .getBuildings().get(0).getFloors().get(0).getRooms().get(0);
        assertEquals(60.0, reloadedRoom.getVolumeM3(), 0.0001);
    }

    @Test
    void assignsCriteriaTemplateToRoom() throws Exception {
        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate(
                "Bathroom",
                new VentilationCriteriaSet(
                        List.of(new FixedFlowCriterion(30.0)),
                        CriteriaCombination.SUM));
        entityManager.persist(template);
        entityManager.flush();

        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        floor.addRoom(new Room("Bathroom", 8.0, 2.5));
        building.addFloor(floor);
        project.addBuilding(building);

        Project savedProject = projectRepository.saveAndFlush(project);
        Building savedBuilding = savedProject.getBuildings().get(0);
        Floor savedFloor = savedBuilding.getFloors().get(0);
        Room savedRoom = savedFloor.getRooms().get(0);

        mockMvc.perform(put(
                "/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/criteria-template",
                savedProject.getId(),
                savedBuilding.getId(),
                savedFloor.getId(),
                savedRoom.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"criteriaTemplateId": %d}
                        """.formatted(template.getId())))
                .andExpect(status().isNoContent());

        entityManager.flush();
        entityManager.clear();

        Project reloadedProject = projectRepository.findById(savedProject.getId())
                .orElseThrow();
        Room reloadedRoom = reloadedProject.getBuildings().get(0)
                .getFloors().get(0)
                .getRooms().get(0);
        assertEquals(template.getId(), reloadedRoom.getCriteriaTemplate().getId());
        assertEquals("Bathroom", reloadedRoom.getCriteriaTemplate().name());
    }

    @Test
    void retrievesAssignedCriteriaTemplateInProjectHierarchy() throws Exception {
        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate(
                "Bathroom",
                new VentilationCriteriaSet(
                        List.of(new FixedFlowCriterion(30.0)),
                        CriteriaCombination.SUM));
        entityManager.persist(template);
        entityManager.flush();

        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Bathroom", 8.0, 2.5);
        room.setCriteriaTemplate(template);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        Project savedProject = projectRepository.saveAndFlush(project);

        mockMvc.perform(get("/api/projects/{id}", savedProject.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath(
                        "$.buildings[0].floors[0].rooms[0].criteriaTemplate.id")
                        .value(template.getId()))
                .andExpect(jsonPath(
                        "$.buildings[0].floors[0].rooms[0].criteriaTemplate.name")
                        .value("Bathroom"));
    }

    @Test
    void roomSpecificCriteriaOverrideTakesPrecedenceOverAssignedTemplate() throws Exception {
        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate(
                "Bathroom",
                new VentilationCriteriaSet(
                        List.of(new FixedFlowCriterion(30.0)),
                        CriteriaCombination.SUM));
        entityManager.persist(template);
        entityManager.flush();

        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Bathroom", 8.0, 2.5);
        room.setCriteriaTemplate(template);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);

        Project savedProject = projectRepository.saveAndFlush(project);
        Building savedBuilding = savedProject.getBuildings().get(0);
        Floor savedFloor = savedBuilding.getFloors().get(0);
        Room savedRoom = savedFloor.getRooms().get(0);

        mockMvc.perform(put(
                "/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/criteria-override",
                savedProject.getId(),
                savedBuilding.getId(),
                savedFloor.getId(),
                savedRoom.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "combination": "SUM",
                          "criteria": [
                            {"type": "FIXED_FLOW", "value": 45.0}
                          ]
                        }
                        """))
                .andExpect(status().isNoContent());

        entityManager.flush();
        entityManager.clear();

        Project reloadedProject = projectRepository.findById(savedProject.getId())
                .orElseThrow();
        Room reloadedRoom = reloadedProject.getBuildings().get(0)
                .getFloors().get(0)
                .getRooms().get(0);
        FixedFlowCriterion effectiveCriterion =
                (FixedFlowCriterion) reloadedRoom.getEffectiveCriteriaSet().criteria().get(0);
        assertEquals(45.0, effectiveCriterion.flowRateLps(), 0.0001);
    }

    @Test
    void retrievesRoomSpecificCriteriaOverrideInProjectHierarchy() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Bathroom", 8.0, 2.5);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(45.0)),
                CriteriaCombination.SUM));
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        Project savedProject = projectRepository.saveAndFlush(project);

        mockMvc.perform(get("/api/projects/{id}", savedProject.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath(
                        "$.buildings[0].floors[0].rooms[0].criteriaOverride.combination")
                        .value("SUM"))
                .andExpect(jsonPath(
                        "$.buildings[0].floors[0].rooms[0].criteriaOverride.criteria[0].type")
                        .value("FIXED_FLOW"))
                .andExpect(jsonPath(
                        "$.buildings[0].floors[0].rooms[0].criteriaOverride.criteria[0].value")
                        .value(45.0));
    }

    @Test
    void clearsInactiveVentilationSettingsWhenChangingModes() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Office", 20, 3);
        room.setVentilationMode(VentilationMode.BOTH);
        room.setAirflowBalanceMethod(AirflowBalanceMethod.PERCENTAGE);
        room.setAirflowReferenceSide(AirflowReferenceSide.SUPPLY);
        room.setAirflowPercentage(90);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(put("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/ventilation",
                project.getId(), building.getId(), floor.getId(), room.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"ventilationMode":"SUPPLY"}
                        """))
                .andExpect(status().isNoContent());
        entityManager.flush();
        entityManager.clear();

        Room reloaded = projectRepository.findById(project.getId()).orElseThrow()
                .getBuildings().get(0).getFloors().get(0).getRooms().get(0);
        assertEquals(VentilationMode.SUPPLY, reloaded.getVentilationMode());
        org.junit.jupiter.api.Assertions.assertNull(reloaded.getAirflowBalanceMethod());
        org.junit.jupiter.api.Assertions.assertNull(reloaded.getAirflowReferenceSide());
        org.junit.jupiter.api.Assertions.assertNull(reloaded.getAirflowPercentage());
    }

    @Test
    void clearsFixedFlowsWhenSwitchingToPercentage() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Office", 20, 3);
        room.configureVentilation(VentilationMode.BOTH, AirflowBalanceMethod.FIXED_FLOWS,
                null, null, 100.0, 90.0);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(put("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/ventilation",
                project.getId(), building.getId(), floor.getId(), room.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"ventilationMode":"BOTH","airflowBalanceMethod":"PERCENTAGE","airflowReferenceSide":"SUPPLY","airflowPercentage":90}
                        """))
                .andExpect(status().isNoContent());
        entityManager.flush();
        entityManager.clear();

        Room reloaded = projectRepository.findById(project.getId()).orElseThrow()
                .getBuildings().get(0).getFloors().get(0).getRooms().get(0);
        assertEquals(90.0, reloaded.getAirflowPercentage());
        org.junit.jupiter.api.Assertions.assertNull(reloaded.getFixedSupplyLps());
        org.junit.jupiter.api.Assertions.assertNull(reloaded.getFixedExtractLps());
    }

    @Test
    void configuresBothRoomFlowsUsingSupplyAsPercentageReference() throws Exception {
        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate(
                "Bathroom",
                new VentilationCriteriaSet(
                        List.of(new FixedFlowCriterion(100.0)),
                        CriteriaCombination.SUM));
        entityManager.persist(template);
        entityManager.flush();

        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Bathroom", 8.0, 2.5);
        room.setCriteriaTemplate(template);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);

        Project savedProject = projectRepository.saveAndFlush(project);
        Building savedBuilding = savedProject.getBuildings().get(0);
        Floor savedFloor = savedBuilding.getFloors().get(0);
        Room savedRoom = savedFloor.getRooms().get(0);

        mockMvc.perform(put(
                "/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/ventilation",
                savedProject.getId(),
                savedBuilding.getId(),
                savedFloor.getId(),
                savedRoom.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "ventilationMode": "BOTH",
                          "airflowBalanceMethod": "PERCENTAGE",
                          "airflowReferenceSide": "SUPPLY",
                          "airflowPercentage": 90.0
                        }
                        """))
                .andExpect(status().isNoContent());

        entityManager.flush();
        entityManager.clear();

        Project reloadedProject = projectRepository.findById(savedProject.getId())
                .orElseThrow();
        Room reloadedRoom = reloadedProject.getBuildings().get(0)
                .getFloors().get(0)
                .getRooms().get(0);
        RoomAirflowResult airflowResult =
                new VentilationCalculator().calculateRoomAirflowResult(reloadedRoom);
        assertEquals(100.0, airflowResult.supplyLps(), 0.0001);
        assertEquals(90.0, airflowResult.extractLps(), 0.0001);
    }

    @Test
    void retrievesRoomVentilationConfigurationInProjectHierarchy() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Bathroom", 8.0, 2.5);
        room.setVentilationMode(VentilationMode.BOTH);
        room.setAirflowBalanceMethod(AirflowBalanceMethod.PERCENTAGE);
        room.setAirflowReferenceSide(AirflowReferenceSide.SUPPLY);
        room.setAirflowPercentage(90.0);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        Project savedProject = projectRepository.saveAndFlush(project);

        mockMvc.perform(get("/api/projects/{id}", savedProject.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath(
                        "$.buildings[0].floors[0].rooms[0].ventilationConfiguration.ventilationMode")
                        .value("BOTH"))
                .andExpect(jsonPath(
                        "$.buildings[0].floors[0].rooms[0].ventilationConfiguration.airflowBalanceMethod")
                        .value("PERCENTAGE"))
                .andExpect(jsonPath(
                        "$.buildings[0].floors[0].rooms[0].ventilationConfiguration.airflowReferenceSide")
                        .value("SUPPLY"))
                .andExpect(jsonPath(
                        "$.buildings[0].floors[0].rooms[0].ventilationConfiguration.airflowPercentage")
                        .value(90.0));
    }

    @Test
    void retrievesCalculatedRoomAirflow() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Office", 20, 3);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(100.0)), CriteriaCombination.SUM));
        room.configureVentilation(VentilationMode.BOTH, AirflowBalanceMethod.PERCENTAGE,
                AirflowReferenceSide.SUPPLY, 90.0, null, null);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(get("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/airflow",
                project.getId(), building.getId(), floor.getId(), room.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("READY"))
                .andExpect(jsonPath("$.supplyLps").value(100.0))
                .andExpect(jsonPath("$.extractLps").value(90.0));
    }

    @Test
    void explainsMissingInputsForRoomAirflow() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Office", 20, 3);
        room.setVentilationMode(VentilationMode.SUPPLY);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(get("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/airflow",
                project.getId(), building.getId(), floor.getId(), room.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("INCOMPLETE"))
                .andExpect(jsonPath("$.message").value("Room criteria must be configured."));
        mockMvc.perform(get("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/airflow",
                project.getId(), building.getId(), floor.getId() + 100000, room.getId()))
                .andExpect(status().isNotFound());
    }

    @Test
    void savesRoomOccupancyForPerPersonAirflow() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Office", 20, 3);
        room.setVentilationMode(VentilationMode.SUPPLY);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new AirFlowPerPersonCriterion(10)), CriteriaCombination.SUM));
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(put("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/occupancy",
                project.getId(), building.getId(), floor.getId(), room.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"numberOfPeople":3}
                        """))
                .andExpect(status().isOk());

        entityManager.flush();
        entityManager.clear();

        mockMvc.perform(get("/api/projects/{id}", project.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[0].numberOfPeople").value(3));
        mockMvc.perform(get("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/airflow",
                project.getId(), building.getId(), floor.getId(), room.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("READY"))
                .andExpect(jsonPath("$.supplyLps").value(30));
    }

    @Test
    void rejectsZeroOccupancyWithoutChangingTheSavedValue() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Office", 20, 3);
        room.setNumberOfPeople(3);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(put("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/occupancy",
                project.getId(), building.getId(), floor.getId(), room.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"numberOfPeople":0}
                        """))
                .andExpect(status().isBadRequest());

        entityManager.flush();
        entityManager.clear();
        mockMvc.perform(get("/api/projects/{id}", project.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[0].numberOfPeople").value(3));
    }

    @Test
    void rejectsFractionalOccupancy() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Office", 20, 3);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(put("/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/occupancy",
                project.getId(), building.getId(), floor.getId(), room.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"numberOfPeople":3.5}
                        """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void reportsSpecificMissingRoomInputsAndAllowsFixedFlowsWithoutCriteria() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room areaRoom = new Room("Area room", null, null, 45.0);
        areaRoom.setVentilationMode(VentilationMode.SUPPLY);
        areaRoom.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new AirFlowPerAreaCriterion(2)), CriteriaCombination.SUM));
        Room occupancyRoom = new Room("Occupancy room", 20, 3);
        occupancyRoom.setVentilationMode(VentilationMode.SUPPLY);
        occupancyRoom.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new AirFlowPerPersonCriterion(10)), CriteriaCombination.SUM));
        Room comparisonRoom = new Room("Comparison room", 20, 3);
        comparisonRoom.setVentilationMode(VentilationMode.SUPPLY);
        comparisonRoom.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(100)), CriteriaCombination.COMPARE));
        Room fixedRoom = new Room("Fixed room", 20, 3);
        fixedRoom.configureVentilation(VentilationMode.BOTH, AirflowBalanceMethod.FIXED_FLOWS,
                null, null, 100.0, 90.0);
        floor.addRoom(areaRoom);
        floor.addRoom(occupancyRoom);
        floor.addRoom(comparisonRoom);
        floor.addRoom(fixedRoom);
        building.addFloor(floor);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);

        String path = "/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/airflow";
        mockMvc.perform(get(path, project.getId(), building.getId(), floor.getId(), areaRoom.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Room area is required for a per-area criterion."));
        mockMvc.perform(get(path, project.getId(), building.getId(), floor.getId(), occupancyRoom.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Room occupancy is required for a per-person criterion."));
        mockMvc.perform(get(path, project.getId(), building.getId(), floor.getId(), comparisonRoom.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Select a criterion before calculating a COMPARE criteria set."));
        mockMvc.perform(get(path, project.getId(), building.getId(), floor.getId(), fixedRoom.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("READY"))
                .andExpect(jsonPath("$.supplyLps").value(100))
                .andExpect(jsonPath("$.extractLps").value(90));
    }

    @Test
    void savesSelectedCriterionForCompareAirflow() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Comparison room", 20, 3);
        room.setVentilationMode(VentilationMode.SUPPLY);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(100), new FixedFlowCriterion(40)),
                CriteriaCombination.COMPARE));
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);
        entityManager.clear();

        Room savedRoom = projectRepository.findById(project.getId()).orElseThrow()
                .getBuildings().get(0).getFloors().get(0).getRooms().get(0);
        String secondCriterionId = savedRoom.getEffectiveCriteriaSet().criteria().get(1).id().toString();

        String roomPath = "/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}";
        mockMvc.perform(put(roomPath + "/selected-criterion",
                project.getId(), building.getId(), floor.getId(), room.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"criterionId\":\"" + secondCriterionId + "\"}"))
                .andExpect(status().isNoContent());

        mockMvc.perform(get(roomPath + "/airflow",
                project.getId(), building.getId(), floor.getId(), room.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("READY"))
                .andExpect(jsonPath("$.supplyLps").value(40));
    }

    @Test
    void rejectsSelectedCriterionOutsideRoomCriteriaSet() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Comparison room", 20, 3);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(100)), CriteriaCombination.COMPARE));
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(put(
                "/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/selected-criterion",
                project.getId(), building.getId(), floor.getId(), room.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"criterionId\":\"" + java.util.UUID.randomUUID() + "\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void exposesEffectiveCriteriaAndSelectedCriterionOnRooms() throws Exception {
        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate(
                "Office",
                new VentilationCriteriaSet(
                        List.of(new FixedFlowCriterion(100), new FixedFlowCriterion(40)),
                        CriteriaCombination.COMPARE));
        entityManager.persist(template);
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Office", 20, 3);
        room.setCriteriaTemplate(template);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);
        entityManager.clear();

        java.util.UUID secondId = projectRepository.findById(project.getId()).orElseThrow()
                .getBuildings().get(0).getFloors().get(0).getRooms().get(0)
                .getEffectiveCriteriaSet().criteria().get(1).id();
        String roomPath = "/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}";
        mockMvc.perform(put(roomPath + "/selected-criterion",
                project.getId(), building.getId(), floor.getId(), room.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"criterionId\":\"" + secondId + "\"}"))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/projects/{id}", project.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[0].effectiveCriteria.combination")
                        .value("COMPARE"))
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[0].effectiveCriteria.criteria[1].id")
                        .value(secondId.toString()))
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[0].selectedCriterionId")
                        .value(secondId.toString()));
    }

    @Test
    void projectTotalsExcludeIncompleteRoomsInsteadOfFailing() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room complete = new Room("Complete", 20, 3);
        complete.setVentilationMode(VentilationMode.SUPPLY);
        complete.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(100)), CriteriaCombination.SUM));
        floor.addRoom(complete);
        floor.addRoom(new Room("Unfinished", 20, 3));
        building.addFloor(floor);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(get("/api/projects/{id}/airflow-totals", project.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.supplyLps").value(100.0))
                .andExpect(jsonPath("$.incompleteRoomCount").value(1));
    }

    @Test
    void retrievesProjectAirflowTotals() throws Exception {
        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate(
                "Bathroom",
                new VentilationCriteriaSet(
                        List.of(new FixedFlowCriterion(100.0)),
                        CriteriaCombination.SUM));
        entityManager.persist(template);
        entityManager.flush();

        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Bathroom", 8.0, 2.5);
        room.setCriteriaTemplate(template);
        room.setVentilationMode(VentilationMode.BOTH);
        room.setAirflowBalanceMethod(AirflowBalanceMethod.PERCENTAGE);
        room.setAirflowReferenceSide(AirflowReferenceSide.SUPPLY);
        room.setAirflowPercentage(90.0);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        Project savedProject = projectRepository.saveAndFlush(project);

        mockMvc.perform(get("/api/projects/{id}/airflow-totals", savedProject.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.supplyLps").value(100.0))
                .andExpect(jsonPath("$.extractLps").value(90.0));
    }

    @Test
    void retrievesFloorAirflowTotals() throws Exception {
        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate(
                "Occupied room",
                new VentilationCriteriaSet(
                        List.of(new FixedFlowCriterion(80.0)),
                        CriteriaCombination.SUM));
        entityManager.persist(template);
        entityManager.flush();

        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Ward", 20.0, 3.0);
        room.setCriteriaTemplate(template);
        room.setVentilationMode(VentilationMode.SUPPLY);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);

        Project savedProject = projectRepository.saveAndFlush(project);
        Building savedBuilding = savedProject.getBuildings().get(0);
        Floor savedFloor = savedBuilding.getFloors().get(0);

        mockMvc.perform(get(
                "/api/projects/{projectId}/buildings/{buildingId}/floors/{floorId}/airflow-totals",
                savedProject.getId(),
                savedBuilding.getId(),
                savedFloor.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.supplyLps").value(80.0))
                .andExpect(jsonPath("$.extractLps").value(0.0));
    }

    @Test
    void retrievesBuildingAirflowTotals() throws Exception {
        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate(
                "Occupied room",
                new VentilationCriteriaSet(
                        List.of(new FixedFlowCriterion(80.0)),
                        CriteriaCombination.SUM));
        entityManager.persist(template);
        entityManager.flush();

        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Ward", 20.0, 3.0);
        room.setCriteriaTemplate(template);
        room.setVentilationMode(VentilationMode.SUPPLY);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);

        Project savedProject = projectRepository.saveAndFlush(project);
        Building savedBuilding = savedProject.getBuildings().get(0);

        mockMvc.perform(get(
                "/api/projects/{projectId}/buildings/{buildingId}/airflow-totals",
                savedProject.getId(),
                savedBuilding.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.supplyLps").value(80.0))
                .andExpect(jsonPath("$.extractLps").value(0.0));
    }

    @Test
    void retrievesVentilationSystemAirflowTotals() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Ward", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.SUPPLY);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(80.0)),
                CriteriaCombination.SUM));
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);

        VentilationSystem system = new VentilationSystem("AHU-1");
        system.addRoom(room);
        project.addVentilationSystem(system);

        Project savedProject = projectRepository.saveAndFlush(project);
        VentilationSystem savedSystem = savedProject.getVentilationSystems().get(0);

        mockMvc.perform(get(
                "/api/projects/{projectId}/ventilation-systems/{systemId}/airflow-totals",
                savedProject.getId(),
                savedSystem.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.supplyLps").value(80.0))
                .andExpect(jsonPath("$.extractLps").value(0.0));
    }

    @Test
    void listsVentilationSystemMembersAndRemovesThem() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Ward", 20.0, 3.0);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        VentilationSystem system = new VentilationSystem("AHU-1");
        project.addVentilationSystem(system);
        projectRepository.saveAndFlush(project);

        String base = "/api/projects/{projectId}/ventilation-systems/{systemId}";
        Long projectId = project.getId();
        Long systemId = system.getId();
        mockMvc.perform(put(base + "/rooms/{id}", projectId, systemId, room.getId()))
                .andExpect(status().isNoContent());
        mockMvc.perform(put(base + "/floors/{id}", projectId, systemId, floor.getId()))
                .andExpect(status().isNoContent());
        mockMvc.perform(put(base + "/buildings/{id}", projectId, systemId, building.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/projects/{projectId}/ventilation-systems", projectId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].roomIds[0]").value(room.getId()))
                .andExpect(jsonPath("$[0].floorIds[0]").value(floor.getId()))
                .andExpect(jsonPath("$[0].buildingIds[0]").value(building.getId()));

        mockMvc.perform(delete(base + "/rooms/{id}", projectId, systemId, room.getId()))
                .andExpect(status().isNoContent());
        mockMvc.perform(delete(base + "/floors/{id}", projectId, systemId, floor.getId()))
                .andExpect(status().isNoContent());
        mockMvc.perform(delete(base + "/buildings/{id}", projectId, systemId, building.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/projects/{projectId}/ventilation-systems", projectId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].roomIds").isEmpty())
                .andExpect(jsonPath("$[0].floorIds").isEmpty())
                .andExpect(jsonPath("$[0].buildingIds").isEmpty());
    }

    @Test
    void deletesRoomAndRemovesItFromVentilationSystems() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room ward = new Room("Ward", 20.0, 3.0);
        Room office = new Room("Office", 10.0, 3.0);
        floor.addRoom(ward);
        floor.addRoom(office);
        building.addFloor(floor);
        project.addBuilding(building);
        VentilationSystem system = new VentilationSystem("AHU-1");
        project.addVentilationSystem(system);
        system.addRoom(ward);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(delete("/api/projects/{p}/buildings/{b}/floors/{f}/rooms/{r}",
                project.getId(), building.getId(), floor.getId(), ward.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/projects/{id}", project.getId()))
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms.length()").value(1))
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[0].name").value("Office"));
        mockMvc.perform(get("/api/projects/{id}/ventilation-systems", project.getId()))
                .andExpect(jsonPath("$[0].roomIds").isEmpty());
    }

    @Test
    void deletesFloorAndBuildingWithEverythingInsideAndCleansSystems() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor ground = new Floor("Ground floor");
        Floor first = new Floor("First floor");
        Room ward = new Room("Ward", 20.0, 3.0);
        ground.addRoom(ward);
        building.addFloor(ground);
        building.addFloor(first);
        project.addBuilding(building);
        VentilationSystem system = new VentilationSystem("AHU-1");
        project.addVentilationSystem(system);
        system.addRoom(ward);
        system.addFloor(ground);
        system.addBuilding(building);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(delete("/api/projects/{p}/buildings/{b}/floors/{f}",
                project.getId(), building.getId(), ground.getId()))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/projects/{id}", project.getId()))
                .andExpect(jsonPath("$.buildings[0].floors.length()").value(1))
                .andExpect(jsonPath("$.buildings[0].floors[0].name").value("First floor"));
        mockMvc.perform(get("/api/projects/{id}/ventilation-systems", project.getId()))
                .andExpect(jsonPath("$[0].roomIds").isEmpty())
                .andExpect(jsonPath("$[0].floorIds").isEmpty())
                .andExpect(jsonPath("$[0].buildingIds[0]").value(building.getId()));

        mockMvc.perform(delete("/api/projects/{p}/buildings/{b}", project.getId(), building.getId()))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/projects/{id}", project.getId()))
                .andExpect(jsonPath("$.buildings").isEmpty());
        mockMvc.perform(get("/api/projects/{id}/ventilation-systems", project.getId()))
                .andExpect(jsonPath("$[0].buildingIds").isEmpty());
    }

    @Test
    void deletesProjectWithEverythingInside() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        floor.addRoom(new Room("Ward", 20.0, 3.0));
        building.addFloor(floor);
        project.addBuilding(building);
        project.addVentilationSystem(new VentilationSystem("AHU-1"));
        projectRepository.saveAndFlush(project);

        mockMvc.perform(delete("/api/projects/{id}", project.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/projects/{id}", project.getId()))
                .andExpect(status().isNotFound());
    }

    @Test
    void returnsNotFoundWhenDeletingUnknownHierarchyItems() throws Exception {
        Project project = projectRepository.saveAndFlush(new Project("Hospital"));

        mockMvc.perform(delete("/api/projects/{id}", 999999)).andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/projects/{p}/buildings/{b}", project.getId(), 999999))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/projects/{p}/buildings/{b}/floors/{f}", project.getId(), 1, 999999))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/projects/{p}/buildings/{b}/floors/{f}/rooms/{r}", project.getId(), 1, 1, 999999))
                .andExpect(status().isNotFound());
    }

    @Test
    void deletesAVentilationSystemWithoutDeletingItsRooms() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Ward", 20.0, 3.0);
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);
        VentilationSystem system = new VentilationSystem("AHU-1");
        project.addVentilationSystem(system);
        system.addRoom(room);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(delete("/api/projects/{p}/ventilation-systems/{s}", project.getId(), system.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/projects/{id}/ventilation-systems", project.getId()))
                .andExpect(jsonPath("$").isEmpty());
        mockMvc.perform(get("/api/projects/{id}", project.getId()))
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[0].name").value("Ward"));
        mockMvc.perform(delete("/api/projects/{p}/ventilation-systems/{s}", project.getId(), 999999))
                .andExpect(status().isNotFound());
    }

    @Test
    void renamesProjectBuildingFloorAndVentilationSystem() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Building annex = new Building("Annex");
        Floor floor = new Floor("Ground floor");
        building.addFloor(floor);
        project.addBuilding(building);
        project.addBuilding(annex);
        VentilationSystem system = new VentilationSystem("AHU-1");
        project.addVentilationSystem(system);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(put("/api/projects/{p}", project.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"General Hospital\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("General Hospital"));
        mockMvc.perform(put("/api/projects/{p}/buildings/{b}", project.getId(), building.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"North block\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("North block"));
        mockMvc.perform(put("/api/projects/{p}/buildings/{b}/floors/{f}",
                project.getId(), building.getId(), floor.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Lower ground\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Lower ground"));
        mockMvc.perform(put("/api/projects/{p}/ventilation-systems/{s}", project.getId(), system.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"AHU-2\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("AHU-2"));

        entityManager.clear();
        mockMvc.perform(get("/api/projects/{id}", project.getId()))
                .andExpect(jsonPath("$.name").value("General Hospital"))
                .andExpect(jsonPath("$.buildings[?(@.name=='North block')].floors[0].name").value("Lower ground"))
                .andExpect(jsonPath("$.buildings[?(@.name=='Main block')]").isEmpty());
    }

    @Test
    void rejectsBlankAndUnknownRenames() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(put("/api/projects/{p}/buildings/{b}", project.getId(), building.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\" \"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(put("/api/projects/{p}", 999999)
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\"}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/api/projects/{p}/buildings/{b}", project.getId(), 999999)
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void rejectsRenamingABuildingToASiblingName() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        project.addBuilding(building);
        project.addBuilding(new Building("Annex"));
        projectRepository.saveAndFlush(project);

        mockMvc.perform(put("/api/projects/{p}/buildings/{b}", project.getId(), building.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"annex\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void rejectsRenamingAProjectToAnExistingName() throws Exception {
        Project project = projectRepository.saveAndFlush(new Project("Hospital"));
        projectRepository.saveAndFlush(new Project("Clinic"));

        mockMvc.perform(put("/api/projects/{p}", project.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Clinic\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void createsVentilationSystem() throws Exception {
        Project project = projectRepository.saveAndFlush(new Project("Hospital"));

        mockMvc.perform(post(
                "/api/projects/{projectId}/ventilation-systems",
                project.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"AHU-1"}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("AHU-1"));
    }

    @Test
    void assignsRoomToVentilationSystem() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Ward", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.SUPPLY);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(80.0)),
                CriteriaCombination.SUM));
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);

        VentilationSystem system = new VentilationSystem("AHU-1");
        project.addVentilationSystem(system);

        Project savedProject = projectRepository.saveAndFlush(project);
        Building savedBuilding = savedProject.getBuildings().get(0);
        Floor savedFloor = savedBuilding.getFloors().get(0);
        Room savedRoom = savedFloor.getRooms().get(0);
        VentilationSystem savedSystem = savedProject.getVentilationSystems().get(0);

        mockMvc.perform(put(
                "/api/projects/{projectId}/ventilation-systems/{systemId}/rooms/{roomId}",
                savedProject.getId(),
                savedSystem.getId(),
                savedRoom.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get(
                "/api/projects/{projectId}/ventilation-systems/{systemId}/airflow-totals",
                savedProject.getId(),
                savedSystem.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.supplyLps").value(80.0))
                .andExpect(jsonPath("$.extractLps").value(0.0));
    }

    @Test
    void assignsFloorToVentilationSystem() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Ward", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.SUPPLY);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(80.0)),
                CriteriaCombination.SUM));
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);

        VentilationSystem system = new VentilationSystem("AHU-1");
        project.addVentilationSystem(system);

        Project savedProject = projectRepository.saveAndFlush(project);
        Building savedBuilding = savedProject.getBuildings().get(0);
        Floor savedFloor = savedBuilding.getFloors().get(0);
        VentilationSystem savedSystem = savedProject.getVentilationSystems().get(0);

        mockMvc.perform(put(
                "/api/projects/{projectId}/ventilation-systems/{systemId}/floors/{floorId}",
                savedProject.getId(),
                savedSystem.getId(),
                savedFloor.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get(
                "/api/projects/{projectId}/ventilation-systems/{systemId}/airflow-totals",
                savedProject.getId(),
                savedSystem.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.supplyLps").value(80.0))
                .andExpect(jsonPath("$.extractLps").value(0.0));
    }

    @Test
    void assignsBuildingToVentilationSystem() throws Exception {
        Project project = new Project("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room room = new Room("Ward", 20.0, 3.0);
        room.setVentilationMode(VentilationMode.SUPPLY);
        room.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(80.0)),
                CriteriaCombination.SUM));
        floor.addRoom(room);
        building.addFloor(floor);
        project.addBuilding(building);

        VentilationSystem system = new VentilationSystem("AHU-1");
        project.addVentilationSystem(system);

        Project savedProject = projectRepository.saveAndFlush(project);
        Building savedBuilding = savedProject.getBuildings().get(0);
        VentilationSystem savedSystem = savedProject.getVentilationSystems().get(0);

        mockMvc.perform(put(
                "/api/projects/{projectId}/ventilation-systems/{systemId}/buildings/{buildingId}",
                savedProject.getId(),
                savedSystem.getId(),
                savedBuilding.getId()))
                .andExpect(status().isNoContent());

        mockMvc.perform(get(
                "/api/projects/{projectId}/ventilation-systems/{systemId}/airflow-totals",
                savedProject.getId(),
                savedSystem.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.supplyLps").value(80.0))
                .andExpect(jsonPath("$.extractLps").value(0.0));
    }

    @Test
    void listsVentilationSystemsForProject() throws Exception {
        Project project = new Project("Hospital");
        project.addVentilationSystem(new VentilationSystem("AHU-1"));
        Project savedProject = projectRepository.saveAndFlush(project);

        mockMvc.perform(get(
                "/api/projects/{projectId}/ventilation-systems",
                savedProject.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(
                        savedProject.getVentilationSystems().get(0).getId()))
                .andExpect(jsonPath("$[0].name").value("AHU-1"));
    }
}