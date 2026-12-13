package io.github.shafihi.ventschedule.security;

import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.HandlerMapping;

import io.github.shafihi.ventschedule.repository.ProjectRepository;
import io.github.shafihi.ventschedule.repository.VentilationCriteriaTemplateRepository;

// Answers 404 for any project or template that belongs to someone else, so ids cannot be probed.
@Component
public class OwnershipInterceptor implements HandlerInterceptor {
    private final ProjectRepository projects;
    private final VentilationCriteriaTemplateRepository templates;

    public OwnershipInterceptor(ProjectRepository projects, VentilationCriteriaTemplateRepository templates) {
        this.projects = projects;
        this.templates = templates;
    }

    @Override
    @SuppressWarnings("unchecked")
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        Map<String, String> variables = (Map<String, String>) request
                .getAttribute(HandlerMapping.URI_TEMPLATE_VARIABLES_ATTRIBUTE);
        if (variables == null) {
            return true;
        }
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (!(authentication != null && authentication.getPrincipal() instanceof AuthenticatedUser user)) {
            return true;
        }
        String path = request.getRequestURI();
        boolean allowed = true;
        if (path.startsWith("/api/projects/")) {
            String id = variables.containsKey("projectId") ? variables.get("projectId") : variables.get("id");
            allowed = id == null || projects.existsByIdAndOwnerId(Long.valueOf(id), user.id());
        } else if (path.startsWith("/api/criteria-templates/")) {
            String id = variables.get("id");
            allowed = id == null || templates.existsByIdAndOwnerId(Long.valueOf(id), user.id());
        }
        if (!allowed) {
            response.setStatus(HttpStatus.NOT_FOUND.value());
        }
        return allowed;
    }
}
