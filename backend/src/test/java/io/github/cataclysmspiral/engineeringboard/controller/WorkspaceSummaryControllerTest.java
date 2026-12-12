package io.github.cataclysmspiral.engineeringboard.controller;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import io.github.cataclysmspiral.engineeringboard.dto.WorkspaceSummaryResponse;
import io.github.cataclysmspiral.engineeringboard.service.WorkspaceSummaryService;

/**
 * WorkspaceSummaryControllerTest verifies the authenticated workspace summary
 * HTTP contract.
 */
@AutoConfigureMockMvc(addFilters = false)
@WebMvcTest(WorkspaceSummaryController.class)
class WorkspaceSummaryControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private WorkspaceSummaryService workspaceSummaryService;

    @Test
    void summaryShouldReturnBoardColumnAndTaskTotals()
            throws Exception {
        when(workspaceSummaryService.getSummary())
                .thenReturn(new WorkspaceSummaryResponse(5L, 13L, 50L));

        mockMvc.perform(get("/api/workspace/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.boards").value(5))
                .andExpect(jsonPath("$.columns").value(13))
                .andExpect(jsonPath("$.tasks").value(50));

        verify(workspaceSummaryService).getSummary();
    }

    @Test
    void summaryShouldReturnZeroTotalsForAnEmptyWorkspace()
            throws Exception {
        when(workspaceSummaryService.getSummary())
                .thenReturn(new WorkspaceSummaryResponse(0L, 0L, 0L));

        mockMvc.perform(get("/api/workspace/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.boards").value(0))
                .andExpect(jsonPath("$.columns").value(0))
                .andExpect(jsonPath("$.tasks").value(0));
    }
}
