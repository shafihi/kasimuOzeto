package io.github.shafihi.ventschedule;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.test.context.TestSecurityContextHolder;

import io.github.shafihi.ventschedule.domain.AppUser;
import io.github.shafihi.ventschedule.domain.Project;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaSet;
import io.github.shafihi.ventschedule.domain.VentilationCriteriaTemplate;
import io.github.shafihi.ventschedule.repository.AppUserRepository;
import io.github.shafihi.ventschedule.security.AuthenticatedUser;

// Signs a fresh user in before each test so requests are authenticated and data has an owner.
abstract class SignedInTestBase {
    @Autowired
    private AppUserRepository userRepository;

    protected AppUser owner;

    @BeforeEach
    void signIn() {
        owner = userRepository.saveAndFlush(new AppUser("owner@example.com", "not-a-real-hash"));
        signInAs(owner);
    }

    @AfterEach
    void signOut() {
        TestSecurityContextHolder.clearContext();
    }

    protected void signInAs(AppUser user) {
        AuthenticatedUser principal = AuthenticatedUser.from(user);
        TestSecurityContextHolder.setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities()));
    }

    protected AppUser anotherUser(String email) {
        return userRepository.saveAndFlush(new AppUser(email, "not-a-real-hash"));
    }

    protected Project ownedProject(String name) {
        Project project = new Project(name);
        project.setOwner(owner);
        return project;
    }

    protected VentilationCriteriaTemplate ownedTemplate(String name, VentilationCriteriaSet criteriaSet) {
        VentilationCriteriaTemplate template = new VentilationCriteriaTemplate(name, criteriaSet);
        template.setOwner(owner);
        return template;
    }
}
