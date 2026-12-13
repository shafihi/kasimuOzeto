package io.github.shafihi.ventschedule.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.shafihi.ventschedule.domain.VentilationCriteriaSet;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaTemplate;
import io.github.shafihi.ventschedule.repository.AppUserRepository;
import io.github.shafihi.ventschedule.repository.RoomRepository;
import io.github.shafihi.ventschedule.repository.VentilationCriteriaTemplateRepository;

@Service
public class VentilationCriteriaTemplateService {
    private final VentilationCriteriaTemplateRepository repository;

    private final RoomRepository roomRepository;

    private final AppUserRepository userRepository;

    public VentilationCriteriaTemplateService(
            VentilationCriteriaTemplateRepository repository, RoomRepository roomRepository,
            AppUserRepository userRepository) {
        this.userRepository = userRepository;
        this.repository = repository;
        this.roomRepository = roomRepository;
    }

    public enum DeleteResult { DELETED, NOT_FOUND, IN_USE }

    // Returns empty when the template does not exist.
    @Transactional(readOnly = true)
    public Optional<Integer> countRoomsUsing(Long id) {
        return repository.findById(id)
                .map(template -> roomRepository.findByCriteriaTemplateId(id).size());
    }

    // Refuses to delete a template that rooms use unless the caller agrees to unassign them.
    @Transactional
    public DeleteResult delete(Long id, boolean unassignRooms) {
        Optional<VentilationCriteriaTemplate> template = repository.findById(id);
        if (template.isEmpty()) {
            return DeleteResult.NOT_FOUND;
        }
        var rooms = roomRepository.findByCriteriaTemplateId(id);
        if (!rooms.isEmpty() && !unassignRooms) {
            return DeleteResult.IN_USE;
        }
        rooms.forEach(room -> room.clearCriteriaTemplate());
        roomRepository.flush();
        repository.delete(template.get());
        repository.flush();
        return DeleteResult.DELETED;
    }

    @Transactional
    public Optional<VentilationCriteriaTemplate> rename(Long id, String name) {
        return repository.findById(id).map(template -> {
            template.rename(name);
            repository.flush();
            return template;
        });
    }

    // Renames the template and replaces its criteria; rooms that had picked one of the old criteria lose that choice.
    @Transactional
    public Optional<VentilationCriteriaTemplate> edit(Long id, String name, VentilationCriteriaSet criteriaSet) {
        return repository.findById(id).map(template -> {
            template.rename(name);
            template.replaceCriteriaSet(criteriaSet);
            roomRepository.findByCriteriaTemplateId(id).forEach(room -> room.clearSelectedCriterion());
            repository.flush();
            return template;
        });
    }

    @Transactional
    public VentilationCriteriaTemplate create(String name, VentilationCriteriaSet criteriaSet, Long ownerId) {
        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate(name, criteriaSet);
        template.setOwner(userRepository.getReferenceById(ownerId));
        return repository.saveAndFlush(template);
    }

    @Transactional(readOnly = true)
    public List<VentilationCriteriaTemplate> findAll(Long ownerId) {
        return repository.findByOwnerId(ownerId);
    }

    @Transactional(readOnly = true)
    public Optional<VentilationCriteriaTemplate> findById(Long id) {
        return repository.findById(id);
    }
}
