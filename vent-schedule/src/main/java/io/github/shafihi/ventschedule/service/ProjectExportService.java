package io.github.shafihi.ventschedule.service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Optional;

import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.shafihi.ventschedule.calculation.IncompleteRoomAirflowException;
import io.github.shafihi.ventschedule.calculation.RoomAirflowResult;
import io.github.shafihi.ventschedule.calculation.RoomAirflowTotals;
import io.github.shafihi.ventschedule.calculation.VentilationCalculator;
import io.github.shafihi.ventschedule.domain.Building;
import io.github.shafihi.ventschedule.domain.Floor;
import io.github.shafihi.ventschedule.domain.Project;
import io.github.shafihi.ventschedule.domain.Room;
import io.github.shafihi.ventschedule.domain.VentilationMode;
import io.github.shafihi.ventschedule.repository.ProjectRepository;

// Builds an Excel workbook of a project's room schedule and airflow totals.
@Service
public class ProjectExportService {
    private final ProjectRepository projectRepository;
    private final VentilationCalculator calculator = new VentilationCalculator();

    public ProjectExportService(ProjectRepository projectRepository) {
        this.projectRepository = projectRepository;
    }

    // Returns empty when the project does not exist.
    @Transactional(readOnly = true)
    public Optional<ExportedProject> export(Long projectId) {
        return projectRepository.findById(projectId).map(project -> new ExportedProject(project.getName(), build(project)));
    }

    public record ExportedProject(String projectName, byte[] workbook) {
    }

    private byte[] build(Project project) {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            CellStyle header = headerStyle(workbook);
            writeRooms(workbook.createSheet("Room schedule"), header, project);
            writeTotals(workbook.createSheet("Totals"), header, project);
            writeSystems(workbook.createSheet("Ventilation systems"), header, project);
            workbook.write(out);
            return out.toByteArray();
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
    }

    private CellStyle headerStyle(Workbook workbook) {
        Font bold = workbook.createFont();
        bold.setBold(true);
        CellStyle style = workbook.createCellStyle();
        style.setFont(bold);
        return style;
    }

    private void writeHeader(Sheet sheet, CellStyle style, String... titles) {
        Row row = sheet.createRow(0);
        for (int column = 0; column < titles.length; column++) {
            row.createCell(column).setCellValue(titles[column]);
            row.getCell(column).setCellStyle(style);
        }
        sheet.createFreezePane(0, 1);
    }

    private void finish(Sheet sheet, int columns) {
        for (int column = 0; column < columns; column++) {
            sheet.autoSizeColumn(column);
        }
    }

    private void writeRooms(Sheet sheet, CellStyle header, Project project) {
        writeHeader(sheet, header, "Building", "Floor", "Room", "Area (m²)", "Height (m)", "Volume (m³)",
                "Criteria", "Ventilation", "Occupancy", "Supply (L/s)", "Extract (L/s)", "Status");
        int rowIndex = 1;
        for (Building building : project.getBuildings()) {
            for (Floor floor : building.getFloors()) {
                for (Room room : floor.getRooms()) {
                    Row row = sheet.createRow(rowIndex++);
                    row.createCell(0).setCellValue(building.getName());
                    row.createCell(1).setCellValue(floor.getName());
                    row.createCell(2).setCellValue(room.getName());
                    setNumber(row, 3, room.getAreaM2());
                    setNumber(row, 4, room.getHeightM());
                    setNumber(row, 5, room.getVolumeM3());
                    row.createCell(6).setCellValue(criteriaLabel(room));
                    row.createCell(7).setCellValue(ventilationLabel(room.getVentilationMode()));
                    setNumber(row, 8, room.getNumberOfPeople() == null ? null : room.getNumberOfPeople().doubleValue());
                    try {
                        RoomAirflowResult result = calculator.calculateRoomAirflowResult(room);
                        row.createCell(9).setCellValue(result.supplyLps());
                        row.createCell(10).setCellValue(result.extractLps());
                        row.createCell(11).setCellValue("Complete");
                    } catch (IncompleteRoomAirflowException exception) {
                        row.createCell(11).setCellValue("Incomplete");
                    }
                }
            }
        }
        finish(sheet, 12);
    }

    private void writeTotals(Sheet sheet, CellStyle header, Project project) {
        writeHeader(sheet, header, "Level", "Name", "Supply (L/s)", "Extract (L/s)", "Rooms not calculated");
        int rowIndex = 1;
        writeTotalsRow(sheet, rowIndex++, "Project", project.getName(),
                calculator.calculateAirflowTotalsForProjectInLps(project));
        for (Building building : project.getBuildings()) {
            writeTotalsRow(sheet, rowIndex++, "Building", building.getName(),
                    calculator.calculateAirflowTotalsForBuildingInLps(building));
            for (Floor floor : building.getFloors()) {
                writeTotalsRow(sheet, rowIndex++, "Floor", building.getName() + " / " + floor.getName(),
                        calculator.calculateAirflowTotalsForFloorInLps(floor));
            }
        }
        finish(sheet, 5);
    }

    private void writeSystems(Sheet sheet, CellStyle header, Project project) {
        writeHeader(sheet, header, "System", "Supply (L/s)", "Extract (L/s)", "Rooms not calculated");
        int rowIndex = 1;
        for (var system : project.getVentilationSystems()) {
            RoomAirflowTotals totals = calculator.calculateAirflowTotalsForVentilationSystemInLps(system);
            Row row = sheet.createRow(rowIndex++);
            row.createCell(0).setCellValue(system.getName());
            row.createCell(1).setCellValue(totals.supplyLps());
            row.createCell(2).setCellValue(totals.extractLps());
            row.createCell(3).setCellValue(totals.incompleteRoomCount());
        }
        finish(sheet, 4);
    }

    private void writeTotalsRow(Sheet sheet, int rowIndex, String level, String name, RoomAirflowTotals totals) {
        Row row = sheet.createRow(rowIndex);
        row.createCell(0).setCellValue(level);
        row.createCell(1).setCellValue(name);
        row.createCell(2).setCellValue(totals.supplyLps());
        row.createCell(3).setCellValue(totals.extractLps());
        row.createCell(4).setCellValue(totals.incompleteRoomCount());
    }

    private void setNumber(Row row, int column, Double value) {
        if (value != null) {
            row.createCell(column).setCellValue(value);
        }
    }

    private String criteriaLabel(Room room) {
        if (room.getCriteriaSetOverride() != null) {
            return "Room-specific";
        }
        return room.getCriteriaTemplate() != null ? room.getCriteriaTemplate().name() : "None";
    }

    private String ventilationLabel(VentilationMode mode) {
        if (mode == null) {
            return "Not set";
        }
        return switch (mode) {
            case SUPPLY -> "Supply only";
            case EXTRACT -> "Extract only";
            case BOTH -> "Supply and extract";
        };
    }
}
