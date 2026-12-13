package io.github.shafihi.ventschedule.controller;

import java.util.Set;

import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class DuplicateNameExceptionHandler {
    private static final Set<String> NAME_INDEXES = Set.of(
            "uq_projects_owner_normalized_name",
            "uq_criteria_templates_owner_normalized_name",
            "uq_buildings_parent_normalized_name",
            "uq_floors_parent_normalized_name",
            "uq_rooms_parent_normalized_name",
            "uq_ventilation_systems_parent_normalized_name");

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<String> handleDuplicateName(DataIntegrityViolationException exception) {
        for (Throwable cause = exception; cause != null; cause = cause.getCause()) {
            if (cause instanceof ConstraintViolationException violation
                    && violation.getConstraintName() != null
                    && NAME_INDEXES.contains(violation.getConstraintName())) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body("An item with this name already exists in this location.");
            }
        }
        throw exception;
    }
}
