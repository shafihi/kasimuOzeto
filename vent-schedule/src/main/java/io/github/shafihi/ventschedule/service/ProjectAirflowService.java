package io.github.shafihi.ventschedule.service;

import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.shafihi.ventschedule.calculation.RoomAirflowTotals;
import io.github.shafihi.ventschedule.calculation.RoomAirflowAssessment;
import io.github.shafihi.ventschedule.calculation.IncompleteRoomAirflowException;
import io.github.shafihi.ventschedule.calculation.VentilationCalculator;
import io.github.shafihi.ventschedule.domain.Floor;
import io.github.shafihi.ventschedule.repository.ProjectRepository;

@Service
public class ProjectAirflowService {
    private final ProjectRepository projectRepository;
    private final ProjectService projectService;
    private final VentilationCalculator calculator = new VentilationCalculator();

    public ProjectAirflowService(ProjectRepository projectRepository, ProjectService projectService) {
        this.projectRepository = projectRepository;
        this.projectService = projectService;
    }

    @Transactional(readOnly = true)
    public Optional<RoomAirflowAssessment> calculateRoomAirflow(
            Long projectId, Long buildingId, Long floorId, Long roomId) {
        return projectService.findRoom(projectId, buildingId, floorId, roomId)
                .map(room -> {
                    try {
                        return RoomAirflowAssessment.ready(calculator.calculateRoomAirflowResult(room));
                    } catch (IncompleteRoomAirflowException exception) {
                        return RoomAirflowAssessment.incomplete(exception.getMessage());
                    }
                });
    }

    @Transactional(readOnly = true)
    public Optional<RoomAirflowTotals> calculateProjectTotals(Long projectId) {
        return projectRepository.findById(projectId)
                .map(calculator::calculateAirflowTotalsForProjectInLps);
    }

    @Transactional(readOnly = true)
    public Optional<RoomAirflowTotals> calculateFloorTotals(
            Long projectId,
            Long buildingId,
            Long floorId) {
        Optional<Floor> floor = projectRepository.findById(projectId)
                .flatMap(project -> project.getBuildings().stream()
                        .filter(building -> building.getId().equals(buildingId))
                        .flatMap(building -> building.getFloors().stream())
                        .filter(candidate -> candidate.getId().equals(floorId))
                        .findFirst());
        return floor.map(calculator::calculateAirflowTotalsForFloorInLps);
    }

    @Transactional(readOnly = true)
    public Optional<RoomAirflowTotals> calculateBuildingTotals(Long projectId, Long buildingId) {
        return projectRepository.findById(projectId)
                .flatMap(project -> project.getBuildings().stream()
                        .filter(building -> building.getId().equals(buildingId))
                        .findFirst())
                .map(calculator::calculateAirflowTotalsForBuildingInLps);
    }

    @Transactional(readOnly = true)
    public Optional<RoomAirflowTotals> calculateVentilationSystemTotals(
            Long projectId,
            Long systemId) {
        return projectRepository.findById(projectId)
                .flatMap(project -> project.getVentilationSystems().stream()
                        .filter(system -> system.getId().equals(systemId))
                        .findFirst())
                .map(calculator::calculateAirflowTotalsForVentilationSystemInLps);
    }
}
