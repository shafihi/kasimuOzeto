package io.github.shafihi.ventschedule;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import io.github.shafihi.ventschedule.domain.AppUser;
import io.github.shafihi.ventschedule.domain.Building;
import io.github.shafihi.ventschedule.domain.CriteriaCombination;
import io.github.shafihi.ventschedule.domain.FixedFlowCriterion;
import io.github.shafihi.ventschedule.domain.Floor;
import io.github.shafihi.ventschedule.domain.Project;
import io.github.shafihi.ventschedule.domain.Room;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaSet;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaTemplate;
import io.github.shafihi.ventschedule.repository.ProjectRepository;
import io.github.shafihi.ventschedule.repository.VentilationCriteriaTemplateRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class OwnershipTest extends SignedInTestBase {
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private VentilationCriteriaTemplateRepository templateRepository;

    private Project othersProject(AppUser other) {
        Project project = new Project("Secret");
        project.setOwner(other);
        project.addBuilding(new Building("Block"));
        return projectRepository.saveAndFlush(project);
    }

    @Test
    void usersOnlySeeTheirOwnProjectsAndTemplates() throws Exception {
        AppUser other = anotherUser("other@example.com");
        othersProject(other);
        projectRepository.saveAndFlush(ownedProject("Mine"));
        VentilationCriteriaTemplate theirs = new VentilationCriteriaTemplate("Theirs",
                new VentilationCriteriaSet(List.of(new FixedFlowCriterion(10.0)), CriteriaCombination.SUM));
        theirs.setOwner(other);
        templateRepository.saveAndFlush(theirs);

        mockMvc.perform(get("/api/projects"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("Mine"));
        mockMvc.perform(get("/api/criteria-templates"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void anotherUsersProjectLooksLikeItDoesNotExist() throws Exception {
        Project secret = othersProject(anotherUser("other@example.com"));
        Long buildingId = secret.getBuildings().get(0).getId();

        mockMvc.perform(get("/api/projects/{id}", secret.getId())).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/projects/{id}/export", secret.getId())).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/projects/{id}/airflow-totals", secret.getId())).andExpect(status().isNotFound());
        mockMvc.perform(put("/api/projects/{id}", secret.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Mine now\"}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/projects/{id}/buildings", secret.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Extra\"}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/projects/{id}/buildings/{buildingId}", secret.getId(), buildingId))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/projects/{id}", secret.getId())).andExpect(status().isNotFound());
    }

    @Test
    void anotherUsersTemplateLooksLikeItDoesNotExist() throws Exception {
        VentilationCriteriaTemplate theirs = new VentilationCriteriaTemplate("Theirs",
                new VentilationCriteriaSet(List.of(new FixedFlowCriterion(10.0)), CriteriaCombination.SUM));
        theirs.setOwner(anotherUser("other@example.com"));
        templateRepository.saveAndFlush(theirs);

        mockMvc.perform(get("/api/criteria-templates/{id}", theirs.getId())).andExpect(status().isNotFound());
        mockMvc.perform(put("/api/criteria-templates/{id}", theirs.getId())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Mine now\"}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/criteria-templates/{id}", theirs.getId())).andExpect(status().isNotFound());
    }

    @Test
    void cannotAssignAnotherUsersTemplateToOwnRoom() throws Exception {
        VentilationCriteriaTemplate theirs = new VentilationCriteriaTemplate("Theirs",
                new VentilationCriteriaSet(List.of(new FixedFlowCriterion(10.0)), CriteriaCombination.SUM));
        theirs.setOwner(anotherUser("other@example.com"));
        templateRepository.saveAndFlush(theirs);
        Project project = ownedProject("Mine");
        Building building = new Building("Block");
        Floor floor = new Floor("Ground");
        floor.addRoom(new Room("Office", 10.0, 3.0));
        building.addFloor(floor);
        project.addBuilding(building);
        projectRepository.saveAndFlush(project);

        mockMvc.perform(put(
                "/api/projects/{p}/buildings/{b}/floors/{f}/rooms/{r}/criteria-template",
                project.getId(), building.getId(), floor.getId(), floor.getRooms().get(0).getId())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"criteriaTemplateId\": " + theirs.getId() + "}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void differentUsersMayUseTheSameProjectName() throws Exception {
        othersProject(anotherUser("other@example.com"));

        mockMvc.perform(post("/api/projects")
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Secret\"}"))
                .andExpect(status().isCreated());
    }
}
