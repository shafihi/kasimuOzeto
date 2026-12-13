package io.github.shafihi.ventschedule;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import io.github.shafihi.ventschedule.repository.AppUserRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class AuthControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AppUserRepository users;

    private static String credentials(String email, String password) {
        return "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}";
    }

    @Test
    void registeringCreatesAnAccountAndSignsTheUserIn() throws Exception {
        MockHttpSession session = new MockHttpSession();

        mockMvc.perform(post("/api/auth/register").session(session)
                .contentType(MediaType.APPLICATION_JSON).content(credentials("Ada@Example.com", "correct horse")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("ada@example.com"));

        mockMvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("ada@example.com"));
    }

    @Test
    void passwordsAreStoredHashed() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON).content(credentials("ada@example.com", "correct horse")))
                .andExpect(status().isCreated());

        String stored = users.findByEmail("ada@example.com").orElseThrow().getPasswordHash();
        org.junit.jupiter.api.Assertions.assertNotEquals("correct horse", stored);
        org.junit.jupiter.api.Assertions.assertTrue(stored.startsWith("$2"));
    }

    @Test
    void loggingInWithTheRightPasswordSignsTheUserIn() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON).content(credentials("ada@example.com", "correct horse")));
        MockHttpSession session = new MockHttpSession();

        mockMvc.perform(post("/api/auth/login").session(session)
                .contentType(MediaType.APPLICATION_JSON).content(credentials("ADA@example.com", "correct horse")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("ada@example.com"));

        mockMvc.perform(get("/api/auth/me").session(session)).andExpect(status().isOk());
    }

    @Test
    void loggingInWithTheWrongPasswordIsRejected() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON).content(credentials("ada@example.com", "correct horse")));
        MockHttpSession session = new MockHttpSession();

        mockMvc.perform(post("/api/auth/login").session(session)
                .contentType(MediaType.APPLICATION_JSON).content(credentials("ada@example.com", "wrong password")))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/auth/me").session(session)).andExpect(status().isUnauthorized());
    }

    @Test
    void loggingOutEndsTheSession() throws Exception {
        MockHttpSession session = new MockHttpSession();
        mockMvc.perform(post("/api/auth/register").session(session)
                .contentType(MediaType.APPLICATION_JSON).content(credentials("ada@example.com", "correct horse")));

        mockMvc.perform(post("/api/auth/logout").session(session)).andExpect(status().isNoContent());

        mockMvc.perform(get("/api/auth/me").session(session)).andExpect(status().isUnauthorized());
    }

    @Test
    void rejectsAShortPasswordAndABadEmail() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON).content(credentials("ada@example.com", "short")))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON).content(credentials("not-an-email", "correct horse")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void apiRequiresALogin() throws Exception {
        mockMvc.perform(get("/api/projects")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/criteria-templates")).andExpect(status().isUnauthorized());
    }

    @Test
    void registeringTheSameEmailTwiceIsAConflict() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON).content(credentials("ada@example.com", "correct horse")))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON).content(credentials("ADA@example.com", "another one 1")))
                .andExpect(status().isConflict());
    }
}
