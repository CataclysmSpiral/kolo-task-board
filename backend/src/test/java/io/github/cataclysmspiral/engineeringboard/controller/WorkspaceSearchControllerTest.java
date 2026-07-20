package io.github.cataclysmspiral.engineeringboard.controller;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import io.github.cataclysmspiral.engineeringboard.dto.BoardSearchResult;
import io.github.cataclysmspiral.engineeringboard.dto.ColumnSearchResult;
import io.github.cataclysmspiral.engineeringboard.dto.TaskSearchResult;
import io.github.cataclysmspiral.engineeringboard.dto.WorkspaceSearchResponse;
import io.github.cataclysmspiral.engineeringboard.service.WorkspaceSearchService;

/**
 * WorkspaceSearchControllerTest verifies the authenticated workspace search
 * HTTP contract and query validation.
 */
@AutoConfigureMockMvc(addFilters = false)
@WebMvcTest(WorkspaceSearchController.class)
class WorkspaceSearchControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private WorkspaceSearchService workspaceSearchService;

    @Test
    void searchShouldReturnGroupedWorkspaceResults()
            throws Exception {
        WorkspaceSearchResponse response =
                new WorkspaceSearchResponse(
                        "release",
                        List.of(
                                new BoardSearchResult(
                                        10L,
                                        "Release Planning",
                                        "Coordinate release work",
                                        "Board Owner"
                                )
                        ),
                        List.of(
                                new ColumnSearchResult(
                                        20L,
                                        "Release Review",
                                        10L,
                                        "Release Planning"
                                )
                        ),
                        List.of(
                                new TaskSearchResult(
                                        30L,
                                        "Prepare release notes",
                                        "Summarize completed work",
                                        20L,
                                        "Release Review",
                                        10L,
                                        "Release Planning"
                                )
                        )
                );

        when(workspaceSearchService.search("  ReLeAsE  "))
                .thenReturn(response);

        mockMvc.perform(
                        get("/api/search")
                                .queryParam(
                                        "q",
                                        "  ReLeAsE  "
                                )
                )
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.query")
                                .value("release")
                )
                .andExpect(
                        jsonPath("$.boards.length()")
                                .value(1)
                )
                .andExpect(
                        jsonPath("$.boards[0].boardId")
                                .value(10)
                )
                .andExpect(
                        jsonPath("$.boards[0].boardName")
                                .value("Release Planning")
                )
                .andExpect(
                        jsonPath(
                                "$.boards[0].ownerDisplayName"
                        ).value("Board Owner")
                )
                .andExpect(
                        jsonPath("$.columns.length()")
                                .value(1)
                )
                .andExpect(
                        jsonPath("$.columns[0].columnId")
                                .value(20)
                )
                .andExpect(
                        jsonPath("$.columns[0].boardId")
                                .value(10)
                )
                .andExpect(
                        jsonPath("$.tasks.length()")
                                .value(1)
                )
                .andExpect(
                        jsonPath("$.tasks[0].taskId")
                                .value(30)
                )
                .andExpect(
                        jsonPath("$.tasks[0].columnId")
                                .value(20)
                )
                .andExpect(
                        jsonPath("$.tasks[0].boardId")
                                .value(10)
                );

        verify(workspaceSearchService)
                .search("  ReLeAsE  ");
    }

    @Test
    void searchShouldRejectMissingQuery()
            throws Exception {
        mockMvc.perform(get("/api/search"))
                .andExpect(status().isBadRequest())
                .andExpect(
                        jsonPath("$.status")
                                .value(400)
                )
                .andExpect(
                        jsonPath("$.error")
                                .value("Bad Request")
                )
                .andExpect(
                        jsonPath("$.message")
                                .value(
                                        "Search query must contain at least 2 characters"
                                )
                )
                .andExpect(
                        jsonPath("$.path")
                                .value("/api/search")
                );

        verifyNoInteractions(workspaceSearchService);
    }

    @Test
    void searchShouldRejectOneCharacterQuery()
            throws Exception {
        mockMvc.perform(
                        get("/api/search")
                                .queryParam("q", "a")
                )
                .andExpect(status().isBadRequest())
                .andExpect(
                        jsonPath("$.message")
                                .value(
                                        "Search query must contain at least 2 characters"
                                )
                );

        verifyNoInteractions(workspaceSearchService);
    }

    @Test
    void searchShouldRejectWhitespaceOnlyQuery()
            throws Exception {
        mockMvc.perform(
                        get("/api/search")
                                .queryParam("q", "   ")
                )
                .andExpect(status().isBadRequest())
                .andExpect(
                        jsonPath("$.message")
                                .value(
                                        "Search query must contain at least 2 characters"
                                )
                );

        verifyNoInteractions(workspaceSearchService);
    }

    @Test
    void searchShouldRejectOverlongQuery()
            throws Exception {
        mockMvc.perform(
                        get("/api/search")
                                .queryParam(
                                        "q",
                                        "a".repeat(121)
                                )
                )
                .andExpect(status().isBadRequest())
                .andExpect(
                        jsonPath("$.message")
                                .value(
                                        "Search query must be at most 120 characters"
                                )
                );

        verifyNoInteractions(workspaceSearchService);
    }
}
