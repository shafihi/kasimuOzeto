package io.github.shafihi.ventschedule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.ByteArrayInputStream;
import java.util.List;

import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import io.github.shafihi.ventschedule.domain.Building;
import io.github.shafihi.ventschedule.domain.CriteriaCombination;
import io.github.shafihi.ventschedule.domain.FixedFlowCriterion;
import io.github.shafihi.ventschedule.domain.Floor;
import io.github.shafihi.ventschedule.domain.Project;
import io.github.shafihi.ventschedule.domain.Room;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaSet;
import io.github.shafihi.ventschedule.domain.VentilationMode;
import io.github.shafihi.ventschedule.domain.VentilationSystem;
import io.github.shafihi.ventschedule.repository.ProjectRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class ProjectExportControllerTest extends SignedInTestBase {
    private static final String XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ProjectRepository projectRepository;

    private Project persistProject() {
        Project project = ownedProject("Hospital");
        Building building = new Building("Main block");
        Floor floor = new Floor("Ground floor");
        Room ward = new Room("Ward", 20.0, 3.0);
        ward.setCriteriaSetOverride(new VentilationCriteriaSet(
                List.of(new FixedFlowCriterion(40.0)), CriteriaCombination.SUM));
        ward.configureVentilation(VentilationMode.SUPPLY, null, null, null, null, null);
        Room store = new Room("Store", 10.0, 3.0);
        floor.addRoom(ward);
        floor.addRoom(store);
        building.addFloor(floor);
        project.addBuilding(building);
        VentilationSystem system = new VentilationSystem("AHU-1");
        project.addVentilationSystem(system);
        system.addRoom(ward);
        return projectRepository.saveAndFlush(project);
    }

    private Workbook download(Long projectId) throws Exception {
        byte[] bytes = mockMvc.perform(get("/api/projects/{id}/export", projectId))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", XLSX))
                .andExpect(header().string("Content-Disposition", "attachment; filename=\"Hospital.xlsx\""))
                .andReturn().getResponse().getContentAsByteArray();
        return new XSSFWorkbook(new ByteArrayInputStream(bytes));
    }

    @Test
    void exportsRoomScheduleWithCalculatedAirflowAndIncompleteRooms() throws Exception {
        Project project = persistProject();

        try (Workbook workbook = download(project.getId())) {
            Sheet rooms = workbook.getSheet("Room schedule");
            assertNotNull(rooms);
            assertEquals(List.of("Building", "Floor", "Room", "Area (m²)", "Height (m)", "Volume (m³)",
                    "Criteria", "Ventilation", "Occupancy", "Supply (L/s)", "Extract (L/s)", "Status"),
                    cells(rooms.getRow(0)));
            Row ward = rooms.getRow(1);
            assertEquals("Main block", ward.getCell(0).getStringCellValue());
            assertEquals("Ward", ward.getCell(2).getStringCellValue());
            assertEquals(60.0, ward.getCell(5).getNumericCellValue());
            assertEquals("Room-specific", ward.getCell(6).getStringCellValue());
            assertEquals("Supply only", ward.getCell(7).getStringCellValue());
            assertEquals(40.0, ward.getCell(9).getNumericCellValue());
            assertEquals(0.0, ward.getCell(10).getNumericCellValue());
            assertEquals("Complete", ward.getCell(11).getStringCellValue());
            Row store = rooms.getRow(2);
            assertEquals("Store", store.getCell(2).getStringCellValue());
            assertEquals("Incomplete", store.getCell(11).getStringCellValue());
        }
    }

    @Test
    void exportsTotalsByProjectBuildingFloorAndVentilationSystem() throws Exception {
        Project project = persistProject();

        try (Workbook workbook = download(project.getId())) {
            Sheet totals = workbook.getSheet("Totals");
            assertNotNull(totals);
            assertEquals(List.of("Level", "Name", "Supply (L/s)", "Extract (L/s)", "Rooms not calculated"),
                    cells(totals.getRow(0)));
            assertEquals(List.of("Project", "Hospital", "40", "0", "1"), cells(totals.getRow(1)));
            assertEquals("Building", totals.getRow(2).getCell(0).getStringCellValue());
            assertEquals("Floor", totals.getRow(3).getCell(0).getStringCellValue());
            assertEquals(40.0, totals.getRow(3).getCell(2).getNumericCellValue());

            Sheet systems = workbook.getSheet("Ventilation systems");
            assertNotNull(systems);
            assertEquals("AHU-1", systems.getRow(1).getCell(0).getStringCellValue());
            assertEquals(40.0, systems.getRow(1).getCell(1).getNumericCellValue());
        }
    }

    @Test
    void keepsUnsafeCharactersOutOfTheDownloadFileName() throws Exception {
        Project project = projectRepository.saveAndFlush(ownedProject("A\"B\r\nC/D"));

        mockMvc.perform(get("/api/projects/{id}/export", project.getId()))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "attachment; filename=\"A_B__C_D.xlsx\""));
    }

    @Test
    void returnsNotFoundForUnknownProject() throws Exception {
        mockMvc.perform(get("/api/projects/{id}/export", 999999)).andExpect(status().isNotFound());
    }

    private List<String> cells(Row row) {
        java.util.ArrayList<String> values = new java.util.ArrayList<>();
        row.forEach(cell -> values.add(switch (cell.getCellType()) {
            case NUMERIC -> new java.text.DecimalFormat("0.##").format(cell.getNumericCellValue());
            default -> cell.getStringCellValue();
        }));
        return values;
    }
}
