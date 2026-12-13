package io.github.shafihi.ventschedule;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import jakarta.persistence.EntityManager;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import io.github.shafihi.ventschedule.domain.Building;
import io.github.shafihi.ventschedule.domain.CriteriaCombination;
import io.github.shafihi.ventschedule.domain.Floor;
import io.github.shafihi.ventschedule.domain.Project;
import io.github.shafihi.ventschedule.domain.Room;
import io.github.shafihi.ventschedule.domain.FixedFlowCriterion;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaSet;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaTemplate;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class VentilationCriteriaTemplateControllerTest extends SignedInTestBase {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private EntityManager entityManager;

    @Test
    void createsReusableCriteriaTemplate() throws Exception {
        mockMvc.perform(post("/api/criteria-templates")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "name": "Bathroom",
                          "combination": "SUM",
                          "criteria": [
                            {"type": "FIXED_FLOW", "value": 30.0}
                          ]
                        }
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("Bathroom"))
                .andExpect(jsonPath("$.combination").value("SUM"))
                .andExpect(jsonPath("$.criteria[0].id").isString())
                .andExpect(jsonPath("$.criteria[0].type").value("FIXED_FLOW"))
                .andExpect(jsonPath("$.criteria[0].value").value(30.0));
    }

    @Test
    void rejectsTemplateNamesThatDifferOnlyByCaseAndSpaces() throws Exception {
        mockMvc.perform(post("/api/criteria-templates")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":"Bathroom","combination":"SUM","criteria":[{"type":"FIXED_FLOW","value":30}]}
                        """))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/criteria-templates")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name":" bathroom ","combination":"SUM","criteria":[{"type":"FIXED_FLOW","value":30}]}
                        """))
                .andExpect(status().isConflict());
    }

    @Test
    void listsReusableCriteriaTemplates() throws Exception {
        mockMvc.perform(post("/api/criteria-templates")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "name": "Bathroom",
                          "combination": "SUM",
                          "criteria": [
                            {"type": "FIXED_FLOW", "value": 30.0}
                          ]
                        }
                        """))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/criteria-templates"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.name == 'Bathroom')]").exists());
    }

    @Test
    void retrievesReusableCriteriaTemplateById() throws Exception {
        VentilationCriteriaTemplate template = ownedTemplate(
                "Bathroom",
                new VentilationCriteriaSet(
                        List.of(new FixedFlowCriterion(30.0)),
                        CriteriaCombination.SUM));
        entityManager.persist(template);
        entityManager.flush();

        mockMvc.perform(get("/api/criteria-templates/{id}", template.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(template.getId()))
                .andExpect(jsonPath("$.name").value("Bathroom"))
                .andExpect(jsonPath("$.combination").value("SUM"))
                .andExpect(jsonPath("$.criteria[0].type").value("FIXED_FLOW"))
                .andExpect(jsonPath("$.criteria[0].value").value(30.0));
    }

    private VentilationCriteriaTemplate persistTemplate(String name) {
        VentilationCriteriaTemplate template = ownedTemplate(
                name,
                new VentilationCriteriaSet(List.of(new FixedFlowCriterion(30.0)), CriteriaCombination.SUM));
        entityManager.persist(template);
        entityManager.flush();
        return template;
    }

    private Project persistProjectWithRoomsUsing(VentilationCriteriaTemplate template, int roomCount) {
        Project project = ownedProject("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        for (int i = 0; i < roomCount; i++) {
            Room room = new Room("Room " + i, 20.0, 3.0);
            room.setCriteriaTemplate(template);
            floor.addRoom(room);
        }
        building.addFloor(floor);
        project.addBuilding(building);
        entityManager.persist(project);
        entityManager.flush();
        return project;
    }

    @Test
    void deletesAnUnusedTemplate() throws Exception {
        VentilationCriteriaTemplate template = persistTemplate("Unused");

        mockMvc.perform(get("/api/criteria-templates/{id}/usage", template.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roomCount").value(0));
        mockMvc.perform(delete("/api/criteria-templates/{id}", template.getId()))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/criteria-templates/{id}", template.getId()))
                .andExpect(status().isNotFound());
    }

    @Test
    void refusesToDeleteATemplateInUseUntilRoomsAreToBeUnassigned() throws Exception {
        VentilationCriteriaTemplate template = persistTemplate("Bathroom");
        persistProjectWithRoomsUsing(template, 2);

        mockMvc.perform(get("/api/criteria-templates/{id}/usage", template.getId()))
                .andExpect(jsonPath("$.roomCount").value(2));
        mockMvc.perform(delete("/api/criteria-templates/{id}", template.getId()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.roomCount").value(2));
        mockMvc.perform(get("/api/criteria-templates/{id}", template.getId()))
                .andExpect(status().isOk());
    }

    @Test
    void deletesATemplateInUseAndUnassignsItsRooms() throws Exception {
        VentilationCriteriaTemplate template = persistTemplate("Bathroom");
        Project project = persistProjectWithRoomsUsing(template, 2);

        mockMvc.perform(delete("/api/criteria-templates/{id}", template.getId())
                .param("unassignRooms", "true"))
                .andExpect(status().isNoContent());

        entityManager.clear();
        mockMvc.perform(get("/api/projects/{id}", project.getId()))
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[0].criteriaTemplate").isEmpty())
                .andExpect(jsonPath("$.buildings[0].floors[0].rooms[1].criteriaTemplate").isEmpty());
    }

    @Test
    void renamesATemplateAndRejectsDuplicateBlankAndUnknown() throws Exception {
        VentilationCriteriaTemplate template = persistTemplate("Bathroom");
        persistTemplate("Office");

        mockMvc.perform(put("/api/criteria-templates/{id}", template.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"WC\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("WC"));
        entityManager.clear();
        mockMvc.perform(get("/api/criteria-templates/{id}", template.getId()))
                .andExpect(jsonPath("$.name").value("WC"));
        mockMvc.perform(put("/api/criteria-templates/{id}", template.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(put("/api/criteria-templates/{id}", 999999)
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\"}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/api/criteria-templates/{id}", template.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"office\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void returnsNotFoundForUnknownTemplateUsageOrDeletion() throws Exception {
        mockMvc.perform(get("/api/criteria-templates/{id}/usage", 999999)).andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/criteria-templates/{id}", 999999)).andExpect(status().isNotFound());
    }

    @Test
    void editsATemplatesCriteriaAndCombination() throws Exception {
        VentilationCriteriaTemplate template = persistTemplate("Bathroom");
        Project project = persistProjectWithRoomsUsing(template, 1);
        Room room = project.getBuildings().get(0).getFloors().get(0).getRooms().get(0);
        room.setSelectedCriterionId(template.criteriaSet().criteria().get(0).id());
        entityManager.flush();
        entityManager.clear();

        mockMvc.perform(put("/api/criteria-templates/{id}/criteria", template.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name": "Bathroom v2", "combination": "COMPARE",
                         "criteria": [{"type": "AIR_CHANGES_PER_HOUR", "value": 8.0},
                                      {"type": "FIXED_FLOW", "value": 12.0}]}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Bathroom v2"))
                .andExpect(jsonPath("$.combination").value("COMPARE"))
                .andExpect(jsonPath("$.criteria.length()").value(2));

        entityManager.clear();
        mockMvc.perform(get("/api/criteria-templates/{id}", template.getId()))
                .andExpect(jsonPath("$.criteria[0].type").value("AIR_CHANGES_PER_HOUR"))
                .andExpect(jsonPath("$.criteria[0].value").value(8.0));
        Room reloaded = entityManager.find(Room.class, room.getId());
        org.junit.jupiter.api.Assertions.assertNull(reloaded.getSelectedCriterionId());
    }

    @Test
    void editingAMissingTemplateReturnsNotFound() throws Exception {
        mockMvc.perform(put("/api/criteria-templates/{id}/criteria", 999999)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"name": "X", "combination": "SUM",
                         "criteria": [{"type": "FIXED_FLOW", "value": 1.0}]}
                        """))
                .andExpect(status().isNotFound());
    }

    @Test
    void editingWithNoCriteriaIsRejected() throws Exception {
        VentilationCriteriaTemplate template = persistTemplate("Bathroom");
        mockMvc.perform(put("/api/criteria-templates/{id}/criteria", template.getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\": \"X\", \"combination\": \"SUM\", \"criteria\": []}"))
                .andExpect(status().isBadRequest());
    }
}
