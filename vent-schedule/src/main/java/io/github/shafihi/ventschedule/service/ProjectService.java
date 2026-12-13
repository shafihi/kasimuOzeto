package io.github.shafihi.ventschedule.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.shafihi.ventschedule.domain.Building;
import io.github.shafihi.ventschedule.domain.AirflowBalanceMethod;
import io.github.shafihi.ventschedule.domain.AirflowReferenceSide;
import io.github.shafihi.ventschedule.domain.Floor;
import io.github.shafihi.ventschedule.domain.Project;
import io.github.shafihi.ventschedule.domain.Room;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaSet;
import io.github.shafihi.ventschedule.domain.VentilationMode;
import io.github.shafihi.ventschedule.domain.VentilationSystem;
import io.github.shafihi.ventschedule.repository.ProjectRepository;
import io.github.shafihi.ventschedule.repository.AppUserRepository;
import io.github.shafihi.ventschedule.repository.VentilationCriteriaTemplateRepository;

@Service
public class ProjectService {
    private final ProjectRepository projectRepository;
    private final VentilationCriteriaTemplateRepository criteriaTemplateRepository;
    private final AppUserRepository userRepository;

    public ProjectService(
            ProjectRepository projectRepository,
            VentilationCriteriaTemplateRepository criteriaTemplateRepository,
            AppUserRepository userRepository) {
        this.userRepository = userRepository;
        this.projectRepository = projectRepository;
        this.criteriaTemplateRepository = criteriaTemplateRepository;
    }

    public Project createProject(String name, Long ownerId) {
        Project project = new Project(name);
        project.setOwner(userRepository.getReferenceById(ownerId));
        return projectRepository.save(project);
    }

    public List<Project> getProjects(Long ownerId, boolean archived) {
        return projectRepository.findByOwnerIdAndArchived(ownerId, archived);
    }

    // Returns false when the project does not exist.
    @Transactional
    public boolean setProjectArchived(Long id, boolean archived) {
        return projectRepository.findById(id)
                .map(project -> {
                    project.setArchived(archived);
                    return true;
                })
                .orElse(false);
    }

    public Optional<Project> findProjectById(Long id) {
        return projectRepository.findById(id);
    }

    @Transactional
    public Optional<Building> createBuilding(Long projectId, String name) {
        return projectRepository.findById(projectId).map(project -> {
            Building building = new Building(name);
            project.addBuilding(building);
            projectRepository.flush();
            return building;
        });
    }

    @Transactional
    public Optional<Floor> createFloor(Long projectId, Long buildingId, String name) {
        return projectRepository.findById(projectId)
                .flatMap(project -> project.getBuildings().stream()
                        .filter(building -> building.getId().equals(buildingId))
                        .findFirst())
                .map(building -> {
                    Floor floor = new Floor(name);
                    building.addFloor(floor);
                    projectRepository.flush();
                    return floor;
                });
    }

    @Transactional
    public Optional<Room> createRoom(
            Long projectId,
            Long buildingId,
            Long floorId,
            String name,
            Double areaM2,
            Double heightM,
            Double volumeM3) {
        return projectRepository.findById(projectId)
                .flatMap(project -> project.getBuildings().stream()
                        .filter(building -> building.getId().equals(buildingId))
                        .flatMap(building -> building.getFloors().stream())
                        .filter(floor -> floor.getId().equals(floorId))
                        .findFirst())
                .map(floor -> {
                    Room room = new Room(name, areaM2, heightM, volumeM3);
                    floor.addRoom(room);
                    projectRepository.flush();
                    return room;
                });
    }

    @Transactional
    public Optional<Room> updateRoomDetails(
            Long projectId,
            Long buildingId,
            Long floorId,
            Long roomId,
            String name,
            Double areaM2,
            Double heightM,
            Double volumeM3) {
        return findRoom(projectId, buildingId, floorId, roomId)
                .map(room -> {
                    room.updateDetails(name, areaM2, heightM, volumeM3);
                    projectRepository.flush();
                    return room;
                });
    }

    @Transactional
    public Optional<Room> setRoomOccupancy(
            Long projectId, Long buildingId, Long floorId, Long roomId, int numberOfPeople) {
        return findRoom(projectId, buildingId, floorId, roomId)
                .map(room -> {
                    room.setNumberOfPeople(numberOfPeople);
                    projectRepository.flush();
                    return room;
                });
    }

    @Transactional
    public Optional<Room> setSelectedCriterion(
            Long projectId, Long buildingId, Long floorId, Long roomId, java.util.UUID criterionId) {
        return findRoom(projectId, buildingId, floorId, roomId)
                .map(room -> {
                    VentilationCriteriaSet criteriaSet = room.getEffectiveCriteriaSet();
                    if (criteriaSet == null || criteriaSet.criteria().stream()
                            .noneMatch(criterion -> criterion.id().equals(criterionId))) {
                        throw new IllegalArgumentException(
                                "Selected criterion must belong to the room's effective criteria set.");
                    }
                    room.setSelectedCriterionId(criterionId);
                    projectRepository.flush();
                    return room;
                });
    }

    @Transactional
    public Optional<Room> assignCriteriaTemplateToRoom(
            Long projectId,
            Long buildingId,
            Long floorId,
            Long roomId,
            Long criteriaTemplateId) {
        return findRoom(projectId, buildingId, floorId, roomId)
                .flatMap(room -> criteriaTemplateRepository.findById(criteriaTemplateId)
                        .filter(template -> projectRepository.existsByIdAndOwnerId(
                                projectId, template.getOwner().getId()))
                        .map(template -> {
                            room.setCriteriaTemplate(template);
                            projectRepository.flush();
                            return room;
                        }));
    }

    @Transactional
    public Optional<Room> setCriteriaOverrideForRoom(
            Long projectId,
            Long buildingId,
            Long floorId,
            Long roomId,
            VentilationCriteriaSet criteriaSet) {
        return findRoom(projectId, buildingId, floorId, roomId)
                .map(room -> {
                    room.setCriteriaSetOverride(criteriaSet);
                    projectRepository.flush();
                    return room;
                });
    }

    @Transactional
    public Optional<Room> clearCriteriaOverrideForRoom(
            Long projectId, Long buildingId, Long floorId, Long roomId) {
        return findRoom(projectId, buildingId, floorId, roomId)
                .map(room -> {
                    room.clearCriteriaSetOverride();
                    projectRepository.flush();
                    return room;
                });
    }

    @Transactional
    public Optional<Room> configureRoomVentilation(
            Long projectId,
            Long buildingId,
            Long floorId,
            Long roomId,
            VentilationMode ventilationMode,
            AirflowBalanceMethod balanceMethod,
            AirflowReferenceSide referenceSide,
            Double airflowPercentage,
            Double fixedSupplyLps,
            Double fixedExtractLps) {
        return findRoom(projectId, buildingId, floorId, roomId)
                .map(room -> {
                    room.configureVentilation(ventilationMode, balanceMethod, referenceSide,
                            airflowPercentage, fixedSupplyLps, fixedExtractLps);
                    projectRepository.flush();
                    return room;
                });
    }

    // Returns false when the project does not exist.
    @Transactional
    public boolean deleteProject(Long projectId) {
        return projectRepository.findById(projectId)
                .map(project -> {
                    projectRepository.delete(project);
                    projectRepository.flush();
                    return true;
                })
                .orElse(false);
    }

    @Transactional
    public boolean deleteBuilding(Long projectId, Long buildingId) {
        return projectRepository.findById(projectId)
                .flatMap(project -> findBuilding(project, buildingId).map(building -> {
                    List<Floor> floors = building.getFloors();
                    List<Room> rooms = floors.stream().flatMap(floor -> floor.getRooms().stream()).toList();
                    detachFromSystems(project, rooms, floors, List.of(building));
                    project.removeBuilding(building);
                    projectRepository.flush();
                    return true;
                }))
                .orElse(false);
    }

    @Transactional
    public boolean deleteFloor(Long projectId, Long buildingId, Long floorId) {
        return projectRepository.findById(projectId)
                .flatMap(project -> findBuilding(project, buildingId)
                        .flatMap(building -> findFloor(building, floorId).map(floor -> {
                            detachFromSystems(project, floor.getRooms(), List.of(floor), List.of());
                            building.removeFloor(floor);
                            projectRepository.flush();
                            return true;
                        })))
                .orElse(false);
    }

    @Transactional
    public boolean deleteRoom(Long projectId, Long buildingId, Long floorId, Long roomId) {
        return projectRepository.findById(projectId)
                .flatMap(project -> findBuilding(project, buildingId)
                        .flatMap(building -> findFloor(building, floorId))
                        .flatMap(floor -> floor.getRooms().stream()
                                .filter(room -> room.getId().equals(roomId))
                                .findFirst()
                                .map(room -> {
                                    detachFromSystems(project, List.of(room), List.of(), List.of());
                                    floor.removeRoom(room);
                                    projectRepository.flush();
                                    return true;
                                })))
                .orElse(false);
    }

    @Transactional
    public Optional<Project> renameProject(Long projectId, String name) {
        return projectRepository.findById(projectId).map(project -> {
            project.rename(name);
            projectRepository.flush();
            return project;
        });
    }

    @Transactional
    public Optional<Building> renameBuilding(Long projectId, Long buildingId, String name) {
        return projectRepository.findById(projectId)
                .flatMap(project -> findBuilding(project, buildingId))
                .map(building -> {
                    building.rename(name);
                    projectRepository.flush();
                    return building;
                });
    }

    @Transactional
    public Optional<Floor> renameFloor(Long projectId, Long buildingId, Long floorId, String name) {
        return projectRepository.findById(projectId)
                .flatMap(project -> findBuilding(project, buildingId))
                .flatMap(building -> findFloor(building, floorId))
                .map(floor -> {
                    floor.rename(name);
                    projectRepository.flush();
                    return floor;
                });
    }

    @Transactional
    public Optional<VentilationSystem> renameVentilationSystem(Long projectId, Long systemId, String name) {
        return projectRepository.findById(projectId)
                .flatMap(project -> project.getVentilationSystems().stream()
                        .filter(system -> system.getId().equals(systemId))
                        .findFirst())
                .map(system -> {
                    system.rename(name);
                    projectRepository.flush();
                    return system;
                });
    }

    @Transactional
    public boolean deleteVentilationSystem(Long projectId, Long systemId) {
        return projectRepository.findById(projectId)
                .flatMap(project -> project.getVentilationSystems().stream()
                        .filter(system -> system.getId().equals(systemId))
                        .findFirst()
                        .map(system -> {
                            project.removeVentilationSystem(system);
                            projectRepository.flush();
                            return true;
                        }))
                .orElse(false);
    }

    private Optional<Building> findBuilding(Project project, Long buildingId) {
        return project.getBuildings().stream()
                .filter(building -> building.getId().equals(buildingId))
                .findFirst();
    }

    private Optional<Floor> findFloor(Building building, Long floorId) {
        return building.getFloors().stream()
                .filter(floor -> floor.getId().equals(floorId))
                .findFirst();
    }

    // Removes deleted items from every ventilation system so no stale memberships remain.
    private void detachFromSystems(
            Project project, List<Room> rooms, List<Floor> floors, List<Building> buildings) {
        for (VentilationSystem system : project.getVentilationSystems()) {
            rooms.forEach(system::removeRoom);
            floors.forEach(system::removeFloor);
            buildings.forEach(system::removeBuilding);
        }
    }

    @Transactional(readOnly = true)
    public Optional<Room> findRoom(
            Long projectId,
            Long buildingId,
            Long floorId,
            Long roomId) {
        return projectRepository.findById(projectId)
                .flatMap(project -> project.getBuildings().stream()
                        .filter(building -> building.getId().equals(buildingId))
                        .flatMap(building -> building.getFloors().stream())
                        .filter(floor -> floor.getId().equals(floorId))
                        .flatMap(floor -> floor.getRooms().stream())
                        .filter(room -> room.getId().equals(roomId))
                        .findFirst());
    }

    @Transactional
    public Optional<VentilationSystem> createVentilationSystem(Long projectId, String name) {
        return projectRepository.findById(projectId).map(project -> {
            VentilationSystem system = new VentilationSystem(name);
            project.addVentilationSystem(system);
            projectRepository.flush();
            return system;
        });
    }

    @Transactional
    public Optional<VentilationSystem> assignRoomToVentilationSystem(
            Long projectId,
            Long systemId,
            Long roomId) {
        return projectRepository.findById(projectId)
                .flatMap(project -> project.getVentilationSystems().stream()
                        .filter(system -> system.getId().equals(systemId))
                        .findFirst()
                        .flatMap(system -> project.getBuildings().stream()
                                .flatMap(building -> building.getFloors().stream())
                                .flatMap(floor -> floor.getRooms().stream())
                                .filter(room -> room.getId().equals(roomId))
                                .findFirst()
                                .map(room -> {
                                    system.addRoom(room);
                                    projectRepository.flush();
                                    return system;
                                })));
    }

    @Transactional
    public Optional<VentilationSystem> assignFloorToVentilationSystem(
            Long projectId,
            Long systemId,
            Long floorId) {
        return projectRepository.findById(projectId)
                .flatMap(project -> project.getVentilationSystems().stream()
                        .filter(system -> system.getId().equals(systemId))
                        .findFirst()
                        .flatMap(system -> project.getBuildings().stream()
                                .flatMap(building -> building.getFloors().stream())
                                .filter(floor -> floor.getId().equals(floorId))
                                .findFirst()
                                .map(floor -> {
                                    system.addFloor(floor);
                                    projectRepository.flush();
                                    return system;
                                })));
    }

    @Transactional
    public Optional<VentilationSystem> assignBuildingToVentilationSystem(
            Long projectId,
            Long systemId,
            Long buildingId) {
        return projectRepository.findById(projectId)
                .flatMap(project -> project.getVentilationSystems().stream()
                        .filter(system -> system.getId().equals(systemId))
                        .findFirst()
                        .flatMap(system -> project.getBuildings().stream()
                                .filter(building -> building.getId().equals(buildingId))
                                .findFirst()
                                .map(building -> {
                                    system.addBuilding(building);
                                    projectRepository.flush();
                                    return system;
                                })));
    }

    @Transactional
    public Optional<VentilationSystem> removeRoomFromVentilationSystem(Long projectId, Long systemId, Long roomId) {
        return projectRepository.findById(projectId)
                .flatMap(project -> project.getVentilationSystems().stream()
                        .filter(system -> system.getId().equals(systemId))
                        .findFirst()
                        .map(system -> {
                            system.getRooms().stream().filter(room -> room.getId().equals(roomId))
                                    .findFirst().ifPresent(system::removeRoom);
                            projectRepository.flush();
                            return system;
                        }));
    }

    @Transactional
    public Optional<VentilationSystem> removeFloorFromVentilationSystem(Long projectId, Long systemId, Long floorId) {
        return projectRepository.findById(projectId)
                .flatMap(project -> project.getVentilationSystems().stream()
                        .filter(system -> system.getId().equals(systemId))
                        .findFirst()
                        .map(system -> {
                            system.getFloors().stream().filter(floor -> floor.getId().equals(floorId))
                                    .findFirst().ifPresent(system::removeFloor);
                            projectRepository.flush();
                            return system;
                        }));
    }

    @Transactional
    public Optional<VentilationSystem> removeBuildingFromVentilationSystem(
            Long projectId, Long systemId, Long buildingId) {
        return projectRepository.findById(projectId)
                .flatMap(project -> project.getVentilationSystems().stream()
                        .filter(system -> system.getId().equals(systemId))
                        .findFirst()
                        .map(system -> {
                            system.getBuildings().stream().filter(building -> building.getId().equals(buildingId))
                                    .findFirst().ifPresent(system::removeBuilding);
                            projectRepository.flush();
                            return system;
                        }));
    }

    @Transactional(readOnly = true)
    public Optional<List<VentilationSystem>> getVentilationSystems(Long projectId) {
        return projectRepository.findById(projectId)
                .map(Project::getVentilationSystems);
    }
}
