package io.github.shafihi.ventschedule.controller;

import jakarta.validation.Valid;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PutMapping;

import io.github.shafihi.ventschedule.domain.Building;
import io.github.shafihi.ventschedule.domain.Floor;
import io.github.shafihi.ventschedule.domain.Project;
import io.github.shafihi.ventschedule.domain.Room;
import io.github.shafihi.ventschedule.calculation.RoomAirflowTotals;
import io.github.shafihi.ventschedule.calculation.RoomAirflowAssessment;
import io.github.shafihi.ventschedule.service.ProjectAirflowService;
import io.github.shafihi.ventschedule.service.ProjectService;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {
        private final ProjectService projectService;
        private final ProjectAirflowService projectAirflowService;

        public ProjectController(
                        ProjectService projectService,
                        ProjectAirflowService projectAirflowService) {
                this.projectService = projectService;
                this.projectAirflowService = projectAirflowService;
        }

        @PostMapping
        public ResponseEntity<ProjectResponse> createProject(
                        @Valid @RequestBody CreateProjectRequest request,
                        @org.springframework.security.core.annotation.AuthenticationPrincipal io.github.shafihi.ventschedule.security.AuthenticatedUser user) {
                Project project = projectService.createProject(request.name(), user.id());
                ProjectResponse response = toResponse(project);
                return ResponseEntity.status(HttpStatus.CREATED).body(response);
        }

        @GetMapping
        public List<ProjectSummaryResponse> getProjects(
                        @org.springframework.web.bind.annotation.RequestParam(defaultValue = "false") boolean archived,
                        @org.springframework.security.core.annotation.AuthenticationPrincipal io.github.shafihi.ventschedule.security.AuthenticatedUser user) {
                return projectService.getProjects(user.id(), archived).stream()
                                .map(project -> new ProjectSummaryResponse(project.getId(), project.getName()))
                                .toList();
        }

        @PutMapping("/{id}")
        public ResponseEntity<RenameResponse> renameProject(
                        @PathVariable Long id, @Valid @RequestBody RenameRequest request) {
                return projectService.renameProject(id, request.name())
                                .map(project -> ResponseEntity.ok(new RenameResponse(project.getId(), project.getName())))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        @PutMapping("/{projectId}/buildings/{buildingId}")
        public ResponseEntity<RenameResponse> renameBuilding(
                        @PathVariable Long projectId, @PathVariable Long buildingId,
                        @Valid @RequestBody RenameRequest request) {
                return projectService.renameBuilding(projectId, buildingId, request.name())
                                .map(building -> ResponseEntity.ok(new RenameResponse(building.getId(), building.getName())))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        @PutMapping("/{projectId}/buildings/{buildingId}/floors/{floorId}")
        public ResponseEntity<RenameResponse> renameFloor(
                        @PathVariable Long projectId, @PathVariable Long buildingId, @PathVariable Long floorId,
                        @Valid @RequestBody RenameRequest request) {
                return projectService.renameFloor(projectId, buildingId, floorId, request.name())
                                .map(floor -> ResponseEntity.ok(new RenameResponse(floor.getId(), floor.getName())))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        @PutMapping("/{projectId}/ventilation-systems/{systemId}")
        public ResponseEntity<RenameResponse> renameVentilationSystem(
                        @PathVariable Long projectId, @PathVariable Long systemId,
                        @Valid @RequestBody RenameRequest request) {
                return projectService.renameVentilationSystem(projectId, systemId, request.name())
                                .map(system -> ResponseEntity.ok(new RenameResponse(system.getId(), system.getName())))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        @DeleteMapping("/{id}")
        public ResponseEntity<Void> deleteProject(@PathVariable Long id) {
                return noContentOrNotFound(projectService.deleteProject(id));
        }

        @DeleteMapping("/{projectId}/buildings/{buildingId}")
        public ResponseEntity<Void> deleteBuilding(@PathVariable Long projectId, @PathVariable Long buildingId) {
                return noContentOrNotFound(projectService.deleteBuilding(projectId, buildingId));
        }

        @DeleteMapping("/{projectId}/buildings/{buildingId}/floors/{floorId}")
        public ResponseEntity<Void> deleteFloor(
                        @PathVariable Long projectId, @PathVariable Long buildingId, @PathVariable Long floorId) {
                return noContentOrNotFound(projectService.deleteFloor(projectId, buildingId, floorId));
        }

        @DeleteMapping("/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}")
        public ResponseEntity<Void> deleteRoom(
                        @PathVariable Long projectId, @PathVariable Long buildingId,
                        @PathVariable Long floorId, @PathVariable Long roomId) {
                return noContentOrNotFound(projectService.deleteRoom(projectId, buildingId, floorId, roomId));
        }

        private ResponseEntity<Void> noContentOrNotFound(boolean found) {
                return found ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build();
        }

        @PutMapping("/{id}/archive")
        public ResponseEntity<Void> archiveProject(@PathVariable Long id) {
                return projectService.setProjectArchived(id, true)
                                ? ResponseEntity.noContent().build()
                                : ResponseEntity.notFound().build();
        }

        @PutMapping("/{id}/restore")
        public ResponseEntity<Void> restoreProject(@PathVariable Long id) {
                return projectService.setProjectArchived(id, false)
                                ? ResponseEntity.noContent().build()
                                : ResponseEntity.notFound().build();
        }

        @GetMapping("/{id}")
        public ResponseEntity<ProjectResponse> getProject(@PathVariable Long id) {
                return projectService.findProjectById(id)
                                .map(project -> ResponseEntity.ok(toResponse(project)))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        @GetMapping("/{id}/airflow-totals")
        public ResponseEntity<RoomAirflowTotals> getProjectAirflowTotals(@PathVariable Long id) {
                return projectAirflowService.calculateProjectTotals(id)
                                .map(totals -> ResponseEntity.ok(totals))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        @GetMapping("/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/airflow")
        public ResponseEntity<RoomAirflowAssessment> getRoomAirflow(
                        @PathVariable Long projectId,
                        @PathVariable Long buildingId,
                        @PathVariable Long floorId,
                        @PathVariable Long roomId) {
                return projectAirflowService.calculateRoomAirflow(projectId, buildingId, floorId, roomId)
                                .map(ResponseEntity::ok)
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        @GetMapping("/{projectId}/buildings/{buildingId}/floors/{floorId}/airflow-totals")
        public ResponseEntity<RoomAirflowTotals> getFloorAirflowTotals(
                        @PathVariable Long projectId,
                        @PathVariable Long buildingId,
                        @PathVariable Long floorId) {
                return projectAirflowService.calculateFloorTotals(projectId, buildingId, floorId)
                                .map(totals -> ResponseEntity.ok(totals))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        @PostMapping("/{projectId}/ventilation-systems")
        public ResponseEntity<VentilationSystemResponse> createVentilationSystem(
                        @PathVariable Long projectId,
                        @Valid @RequestBody CreateVentilationSystemRequest request) {
                return projectService.createVentilationSystem(projectId, request.name())
                                .map(system -> ResponseEntity.status(HttpStatus.CREATED)
                                                .body(VentilationSystemResponse.from(system)))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        @PostMapping("/{projectId}/buildings")
        public ResponseEntity<BuildingResponse> createBuilding(
                        @PathVariable Long projectId,
                        @Valid @RequestBody CreateBuildingRequest request) {
                return projectService.createBuilding(projectId, request.name())
                                .map(building -> ResponseEntity.status(HttpStatus.CREATED)
                                                .body(new BuildingResponse(building.getId(), building.getName(),
                                                                List.of())))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        @PostMapping("/{projectId}/buildings/{buildingId}/floors")
        public ResponseEntity<FloorResponse> createFloor(
                        @PathVariable Long projectId,
                        @PathVariable Long buildingId,
                        @Valid @RequestBody CreateFloorRequest request) {
                return projectService.createFloor(projectId, buildingId, request.name())
                                .map(floor -> ResponseEntity.status(HttpStatus.CREATED)
                                                .body(new FloorResponse(floor.getId(), floor.getName(), List.of())))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        @PostMapping("/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms")
        public ResponseEntity<RoomResponse> createRoom(
                        @PathVariable Long projectId,
                        @PathVariable Long buildingId,
                        @PathVariable Long floorId,
                        @Valid @RequestBody CreateRoomRequest request) {
                return projectService.createRoom(
                                projectId,
                                buildingId,
                                floorId,
                                request.name(),
                                request.areaM2(),
                                request.heightM(),
                                request.volumeM3())
                                .map(room -> ResponseEntity.status(HttpStatus.CREATED)
                                                .body(new RoomResponse(
                                                                room.getId(),
                                                                room.getName(),
                                                                room.getAreaM2(),
                                                                room.getHeightM(),
                                                                room.getVolumeM3(),
                                                                room.isVolumeOverridden(),
                                                                null,
                                                                null,
                                                                null,
                                                                null,
                                                                null,
                                                                null)))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        @PutMapping("/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}")
        public ResponseEntity<RoomResponse> updateRoomDetails(
                        @PathVariable Long projectId,
                        @PathVariable Long buildingId,
                        @PathVariable Long floorId,
                        @PathVariable Long roomId,
                        @Valid @RequestBody UpdateRoomRequest request) {
                return projectService.updateRoomDetails(
                                projectId, buildingId, floorId, roomId,
                                request.name(), request.areaM2(), request.heightM(),
                                request.volumeM3())
                                .map(room -> ResponseEntity.ok(toResponse(room)))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        @PutMapping("/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/occupancy")
        public ResponseEntity<Void> setRoomOccupancy(
                        @PathVariable Long projectId,
                        @PathVariable Long buildingId,
                        @PathVariable Long floorId,
                        @PathVariable Long roomId,
                        @Valid @RequestBody SetRoomOccupancyRequest request) {
                if (projectService.setRoomOccupancy(
                                projectId, buildingId, floorId, roomId, request.numberOfPeople().intValueExact()).isEmpty()) {
                        return ResponseEntity.notFound().build();
                }
                return ResponseEntity.ok().build();
        }

        @PutMapping("/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/selected-criterion")
        public ResponseEntity<Void> setSelectedCriterion(
                        @PathVariable Long projectId,
                        @PathVariable Long buildingId,
                        @PathVariable Long floorId,
                        @PathVariable Long roomId,
                        @Valid @RequestBody SetSelectedCriterionRequest request) {
                try {
                        if (projectService.setSelectedCriterion(
                                        projectId, buildingId, floorId, roomId, request.criterionId()).isEmpty()) {
                                return ResponseEntity.notFound().build();
                        }
                } catch (IllegalArgumentException exception) {
                        return ResponseEntity.badRequest().build();
                }
                return ResponseEntity.noContent().build();
        }

        @PutMapping("/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/criteria-template")
        public ResponseEntity<Void> assignCriteriaTemplateToRoom(
                        @PathVariable Long projectId,
                        @PathVariable Long buildingId,
                        @PathVariable Long floorId,
                        @PathVariable Long roomId,
                        @Valid @RequestBody AssignCriteriaTemplateRequest request) {
                if (projectService.assignCriteriaTemplateToRoom(
                                projectId,
                                buildingId,
                                floorId,
                                roomId,
                                request.criteriaTemplateId()).isEmpty()) {
                        return ResponseEntity.notFound().build();
                }
                return ResponseEntity.noContent().build();
        }

        @PutMapping("/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/criteria-override")
        public ResponseEntity<Void> setRoomCriteriaOverride(
                        @PathVariable Long projectId,
                        @PathVariable Long buildingId,
                        @PathVariable Long floorId,
                        @PathVariable Long roomId,
                        @Valid @RequestBody SetRoomCriteriaOverrideRequest request) {
                if (projectService.setCriteriaOverrideForRoom(
                                projectId,
                                buildingId,
                                floorId,
                                roomId,
                                request.criteriaSet()).isEmpty()) {
                        return ResponseEntity.notFound().build();
                }

                return ResponseEntity.noContent().build();
        }

        @DeleteMapping("/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/criteria-override")
        public ResponseEntity<Void> clearRoomCriteriaOverride(
                        @PathVariable Long projectId,
                        @PathVariable Long buildingId,
                        @PathVariable Long floorId,
                        @PathVariable Long roomId) {
                if (projectService.clearCriteriaOverrideForRoom(projectId, buildingId, floorId, roomId).isEmpty()) {
                        return ResponseEntity.notFound().build();
                }
                return ResponseEntity.noContent().build();
        }

        @PutMapping("/{projectId}/buildings/{buildingId}/floors/{floorId}/rooms/{roomId}/ventilation")
        public ResponseEntity<Void> configureRoomVentilation(
                        @PathVariable Long projectId,
                        @PathVariable Long buildingId,
                        @PathVariable Long floorId,
                        @PathVariable Long roomId,
                        @Valid @RequestBody ConfigureRoomVentilationRequest request) {
                if (projectService.configureRoomVentilation(
                                projectId,
                                buildingId,
                                floorId,
                                roomId,
                                request.ventilationMode(),
                                request.airflowBalanceMethod(),
                                request.airflowReferenceSide(),
                                request.airflowPercentage(),
                                request.fixedSupplyLps(),
                                request.fixedExtractLps()).isEmpty()) {
                        return ResponseEntity.notFound().build();
                }
                return ResponseEntity.noContent().build();
        }

        private ProjectResponse toResponse(Project project) {
                return new ProjectResponse(
                                project.getId(),
                                project.getName(),
                                project.getBuildings().stream()
                                                .map(this::toResponse)
                                                .toList());
        }

        private BuildingResponse toResponse(Building building) {
                return new BuildingResponse(
                                building.getId(),
                                building.getName(),
                                building.getFloors().stream()
                                                .map(this::toResponse)
                                                .toList());
        }

        private FloorResponse toResponse(Floor floor) {
                return new FloorResponse(
                                floor.getId(),
                                floor.getName(),
                                floor.getRooms().stream()
                                                .map(this::toResponse)
                                                .toList());
        }

        private RoomResponse toResponse(Room room) {
                var criteriaTemplate = room.getCriteriaTemplate();
                RoomResponse.CriteriaTemplateSummary criteriaTemplateResponse = criteriaTemplate == null
                                ? null
                                : new RoomResponse.CriteriaTemplateSummary(
                                                criteriaTemplate.getId(),
                                                criteriaTemplate.name());
                var effectiveSet = room.getEffectiveCriteriaSet();
                RoomResponse.CriteriaOverrideSummary effectiveCriteriaResponse = effectiveSet == null
                                ? null
                                : new RoomResponse.CriteriaOverrideSummary(
                                                effectiveSet.combination(),
                                                effectiveSet.criteria().stream()
                                                                .map(VentilationCriterionResponseMapper::toResponse)
                                                                .toList());
                var criteriaSetOverride = room.getCriteriaSetOverride();
                RoomResponse.CriteriaOverrideSummary criteriaOverrideResponse = criteriaSetOverride == null
                                ? null
                                : new RoomResponse.CriteriaOverrideSummary(
                                                criteriaSetOverride.combination(),
                                                criteriaSetOverride.criteria().stream()
                                                                .map(VentilationCriterionResponseMapper::toResponse)
                                                                .toList());
                RoomResponse.VentilationConfiguration ventilationConfigurationResponse = room
                                .getVentilationMode() == null
                                                ? null
                                                : new RoomResponse.VentilationConfiguration(
                                                                room.getVentilationMode(),
                                                                room.getAirflowBalanceMethod(),
                                                                room.getAirflowReferenceSide(),
                                                                room.getAirflowPercentage(),
                                                                room.getFixedSupplyLps(),
                                                                room.getFixedExtractLps());
                return new RoomResponse(
                                room.getId(),
                                room.getName(),
                                room.getAreaM2(),
                                room.getHeightM(),
                                room.getVolumeM3(),
                                room.isVolumeOverridden(),
                                criteriaTemplateResponse,
                                criteriaOverrideResponse,
                                ventilationConfigurationResponse,
                                room.getNumberOfPeople(),
                                effectiveCriteriaResponse,
                                room.getSelectedCriterionId());
        }

        @GetMapping("/{projectId}/buildings/{buildingId}/airflow-totals")
        public ResponseEntity<RoomAirflowTotals> getBuildingAirflowTotals(
                        @PathVariable Long projectId,
                        @PathVariable Long buildingId) {
                return projectAirflowService.calculateBuildingTotals(projectId, buildingId)
                                .map(totals -> ResponseEntity.ok(totals))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        @GetMapping("/{projectId}/ventilation-systems/{systemId}/airflow-totals")
        public ResponseEntity<RoomAirflowTotals> getVentilationSystemAirflowTotals(
                        @PathVariable Long projectId,
                        @PathVariable Long systemId) {
                return projectAirflowService.calculateVentilationSystemTotals(projectId, systemId)
                                .map(totals -> ResponseEntity.ok(totals))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }

        @PutMapping("/{projectId}/ventilation-systems/{systemId}/rooms/{roomId}")
        public ResponseEntity<Void> assignRoomToVentilationSystem(
                        @PathVariable Long projectId,
                        @PathVariable Long systemId,
                        @PathVariable Long roomId) {
                if (projectService.assignRoomToVentilationSystem(projectId, systemId, roomId).isEmpty()) {
                        return ResponseEntity.notFound().build();
                }
                return ResponseEntity.noContent().build();
        }

        @PutMapping("/{projectId}/ventilation-systems/{systemId}/floors/{floorId}")
        public ResponseEntity<Void> assignFloorToVentilationSystem(
                        @PathVariable Long projectId,
                        @PathVariable Long systemId,
                        @PathVariable Long floorId) {
                if (projectService.assignFloorToVentilationSystem(projectId, systemId, floorId).isEmpty()) {
                        return ResponseEntity.notFound().build();
                }
                return ResponseEntity.noContent().build();
        }

        @PutMapping("/{projectId}/ventilation-systems/{systemId}/buildings/{buildingId}")
        public ResponseEntity<Void> assignBuildingToVentilationSystem(
                        @PathVariable Long projectId,
                        @PathVariable Long systemId,
                        @PathVariable Long buildingId) {
                if (projectService.assignBuildingToVentilationSystem(projectId, systemId, buildingId).isEmpty()) {
                        return ResponseEntity.notFound().build();
                }
                return ResponseEntity.noContent().build();
        }

        @DeleteMapping("/{projectId}/ventilation-systems/{systemId}/rooms/{roomId}")
        public ResponseEntity<Void> removeRoomFromVentilationSystem(
                        @PathVariable Long projectId,
                        @PathVariable Long systemId,
                        @PathVariable Long roomId) {
                if (projectService.removeRoomFromVentilationSystem(projectId, systemId, roomId).isEmpty()) {
                        return ResponseEntity.notFound().build();
                }
                return ResponseEntity.noContent().build();
        }

        @DeleteMapping("/{projectId}/ventilation-systems/{systemId}/floors/{floorId}")
        public ResponseEntity<Void> removeFloorFromVentilationSystem(
                        @PathVariable Long projectId,
                        @PathVariable Long systemId,
                        @PathVariable Long floorId) {
                if (projectService.removeFloorFromVentilationSystem(projectId, systemId, floorId).isEmpty()) {
                        return ResponseEntity.notFound().build();
                }
                return ResponseEntity.noContent().build();
        }

        @DeleteMapping("/{projectId}/ventilation-systems/{systemId}/buildings/{buildingId}")
        public ResponseEntity<Void> removeBuildingFromVentilationSystem(
                        @PathVariable Long projectId,
                        @PathVariable Long systemId,
                        @PathVariable Long buildingId) {
                if (projectService.removeBuildingFromVentilationSystem(projectId, systemId, buildingId).isEmpty()) {
                        return ResponseEntity.notFound().build();
                }
                return ResponseEntity.noContent().build();
        }

        @DeleteMapping("/{projectId}/ventilation-systems/{systemId}")
        public ResponseEntity<Void> deleteVentilationSystem(
                        @PathVariable Long projectId, @PathVariable Long systemId) {
                return noContentOrNotFound(projectService.deleteVentilationSystem(projectId, systemId));
        }

        @GetMapping("/{projectId}/ventilation-systems")
        public ResponseEntity<List<VentilationSystemResponse>> getVentilationSystems(
                        @PathVariable Long projectId) {
                return projectService.getVentilationSystems(projectId)
                                .map(systems -> ResponseEntity.ok(systems.stream()
                                                .map(system -> VentilationSystemResponse.from(system))
                                                .toList()))
                                .orElseGet(() -> ResponseEntity.notFound().build());
        }
}
