package io.github.shafihi.ventschedule.controller;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.github.shafihi.ventschedule.service.ProjectExportService;

@RestController
@RequestMapping("/api/projects")
public class ProjectExportController {
    private static final MediaType XLSX =
            MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final ProjectExportService exportService;

    public ProjectExportController(ProjectExportService exportService) {
        this.exportService = exportService;
    }

    @GetMapping("/{id}/export")
    public ResponseEntity<byte[]> export(@PathVariable Long id) {
        return exportService.export(id)
                .map(exported -> ResponseEntity.ok()
                        .contentType(XLSX)
                        .header(HttpHeaders.CONTENT_DISPOSITION,
                                "attachment; filename=\"" + safeFileName(exported.projectName()) + ".xlsx\"")
                        .body(exported.workbook()))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Keeps only characters that are safe inside a header value and file name.
    private String safeFileName(String projectName) {
        String cleaned = projectName.replaceAll("[^A-Za-z0-9 ._-]", "_").trim();
        return cleaned.isEmpty() ? "project" : cleaned;
    }
}
