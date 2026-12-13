package io.github.shafihi.ventschedule.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.github.shafihi.ventschedule.domain.VentilationCriteriaSet;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaTemplate;
import io.github.shafihi.ventschedule.security.AuthenticatedUser;
import io.github.shafihi.ventschedule.service.VentilationCriteriaTemplateService;

@RestController
@RequestMapping("/api/criteria-templates")
public class VentilationCriteriaTemplateController {
    private final VentilationCriteriaTemplateService service;

    public VentilationCriteriaTemplateController(VentilationCriteriaTemplateService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<CriteriaTemplateResponse> create(
            @Valid @RequestBody CreateCriteriaTemplateRequest request,
            @AuthenticationPrincipal AuthenticatedUser user) {
        VentilationCriteriaTemplate template = service.create(request.name(), request.criteriaSet(), user.id());
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(template));
    }

    @GetMapping
    public List<CriteriaTemplateResponse> getAll(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.findAll(user.id()).stream()
                .map(this::toResponse)
                .toList();
    }

    @GetMapping("/{id}")
    public ResponseEntity<CriteriaTemplateResponse> getById(@PathVariable Long id) {
        return service.findById(id)
                .map(template -> ResponseEntity.ok(toResponse(template)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/usage")
    public ResponseEntity<CriteriaTemplateUsageResponse> getUsage(@PathVariable Long id) {
        return service.countRoomsUsing(id)
                .map(count -> ResponseEntity.ok(new CriteriaTemplateUsageResponse(count)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<RenameResponse> rename(@PathVariable Long id, @Valid @RequestBody RenameRequest request) {
        return service.rename(id, request.name())
                .map(template -> ResponseEntity.ok(new RenameResponse(template.getId(), template.name())))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}/criteria")
    public ResponseEntity<CriteriaTemplateResponse> edit(
            @PathVariable Long id, @Valid @RequestBody CreateCriteriaTemplateRequest request) {
        return service.edit(id, request.name(), request.criteriaSet())
                .map(template -> ResponseEntity.ok(toResponse(template)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean unassignRooms) {
        return switch (service.delete(id, unassignRooms)) {
            case DELETED -> ResponseEntity.noContent().build();
            case NOT_FOUND -> ResponseEntity.notFound().build();
            case IN_USE -> ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(new CriteriaTemplateUsageResponse(service.countRoomsUsing(id).orElse(0)));
        };
    }

    private CriteriaTemplateResponse toResponse(VentilationCriteriaTemplate template) {
        VentilationCriteriaSet criteriaSet = template.criteriaSet();
        return new CriteriaTemplateResponse(
                template.getId(),
                template.name(),
                criteriaSet.combination(),
                criteriaSet.criteria().stream()
                        .map(VentilationCriterionResponseMapper::toResponse)
                        .toList());
    }
}
