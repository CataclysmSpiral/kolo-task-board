package io.github.cataclysmspiral.engineeringboard.controller;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;

import io.github.cataclysmspiral.engineeringboard.model.ActivityEvent;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.service.ActivityEventService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

/**
 * ActivityEventControllerTest verifies the REST API behavior of activity-history endpoints.
 *
 * These tests are important because activity history is one of the features
 * that makes this project more than a basic task board.
 */
@AutoConfigureMockMvc(addFilters = false)
@WebMvcTest(ActivityEventController.class)
class ActivityEventControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ActivityEventService activityEventService;

    /**
     * Verifies that GET /api/activity returns all activity events newest first.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void getAllEventsShouldReturnActivityEvents() throws Exception {
        UserAccount owner = createOwner();

        ActivityEvent event = new ActivityEvent(
                owner,
                "TASK_CREATED",
                "Task \"Create backend API\" was created in column \"To Do\".",
                1L,
                10L,
                100L
        );

        ReflectionTestUtils.setField(event, "id", 1L);
        ReflectionTestUtils.setField(event, "createdAt", Instant.parse("2026-07-02T10:00:00Z"));

        when(activityEventService.getAllEvents()).thenReturn(List.of(event));

        mockMvc.perform(get("/api/activity"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].actorId").value(1))
                .andExpect(jsonPath("$[0].actorDisplayName").value("Portfolio Student"))
                .andExpect(jsonPath("$[0].eventType").value("TASK_CREATED"))
                .andExpect(jsonPath("$[0].message").value("Task \"Create backend API\" was created in column \"To Do\"."))
                .andExpect(jsonPath("$[0].boardId").value(1))
                .andExpect(jsonPath("$[0].columnId").value(10))
                .andExpect(jsonPath("$[0].taskId").value(100));
    }

    /**
     * Verifies that GET /api/boards/{boardId}/activity returns activity events
     * for one specific board.
     *
     * @throws Exception if the MockMvc request fails
     */
    @Test
    void getEventsForBoardShouldReturnBoardSpecificActivityEvents() throws Exception {
        UserAccount owner = createOwner();

        ActivityEvent event = new ActivityEvent(
                owner,
                "TASK_MOVED",
                "Task \"Create backend API\" was moved from column \"To Do\" to column \"In Progress\".",
                1L,
                20L,
                100L
        );

        ReflectionTestUtils.setField(event, "id", 2L);
        ReflectionTestUtils.setField(event, "createdAt", Instant.parse("2026-07-02T10:15:00Z"));

        when(activityEventService.getEventsForBoard(1L)).thenReturn(List.of(event));

        mockMvc.perform(get("/api/boards/1/activity"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(2))
                .andExpect(jsonPath("$[0].actorId").value(1))
                .andExpect(jsonPath("$[0].actorDisplayName").value("Portfolio Student"))
                .andExpect(jsonPath("$[0].eventType").value("TASK_MOVED"))
                .andExpect(jsonPath("$[0].message").value("Task \"Create backend API\" was moved from column \"To Do\" to column \"In Progress\"."))
                .andExpect(jsonPath("$[0].boardId").value(1))
                .andExpect(jsonPath("$[0].columnId").value(20))
                .andExpect(jsonPath("$[0].taskId").value(100));
    }
    private UserAccount createOwner() {
        UserAccount owner = new UserAccount(
                "Portfolio Student",
                "student@example.com",
                "hashed-password"
        );

        ReflectionTestUtils.setField(owner, "id", 1L);

        return owner;
    }

}
