package io.github.cataclysmspiral.engineeringboard.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.util.ReflectionTestUtils;

import io.github.cataclysmspiral.engineeringboard.dto.WorkspaceSearchResponse;
import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;
import io.github.cataclysmspiral.engineeringboard.model.Task;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.BoardColumnRepository;
import io.github.cataclysmspiral.engineeringboard.repository.BoardRepository;
import io.github.cataclysmspiral.engineeringboard.repository.TaskRepository;

/**
 * WorkspaceSearchServiceTest verifies query normalization, authenticated
 * identity propagation, result limiting, and grouped response mapping.
 */
@ExtendWith(MockitoExtension.class)
class WorkspaceSearchServiceTest {

    private static final Long USER_ACCOUNT_ID = 42L;
    private static final PageRequest FIRST_FIVE =
            PageRequest.of(0, 5);

    @Mock
    private CurrentUserService currentUserService;

    @Mock
    private BoardRepository boardRepository;

    @Mock
    private BoardColumnRepository boardColumnRepository;

    @Mock
    private TaskRepository taskRepository;

    @InjectMocks
    private WorkspaceSearchService workspaceSearchService;

    @Test
    void searchShouldNormalizeQueryAndMapGroupedResults() {
        UserAccount owner = new UserAccount(
                "Workspace Owner",
                "workspace-owner@example.com",
                "hashed-password"
        );
        ReflectionTestUtils.setField(owner, "id", USER_ACCOUNT_ID);

        Board board = new Board(
                owner,
                "Release Planning",
                "Coordinate release work"
        );
        ReflectionTestUtils.setField(board, "id", 10L);

        BoardColumn column = new BoardColumn(
                board,
                "Release Review",
                0
        );
        ReflectionTestUtils.setField(column, "id", 20L);

        Task task = new Task(
                column,
                "Prepare release notes",
                "Summarize completed work",
                0
        );
        ReflectionTestUtils.setField(task, "id", 30L);

        when(currentUserService.requireCurrentUserId())
                .thenReturn(USER_ACCOUNT_ID);
        when(boardRepository.searchAccessibleBoards(
                USER_ACCOUNT_ID,
                "release",
                FIRST_FIVE
        )).thenReturn(List.of(board));
        when(boardColumnRepository.searchAccessibleColumns(
                USER_ACCOUNT_ID,
                "release",
                FIRST_FIVE
        )).thenReturn(List.of(column));
        when(taskRepository.searchAccessibleTasks(
                USER_ACCOUNT_ID,
                "release",
                FIRST_FIVE
        )).thenReturn(List.of(task));

        WorkspaceSearchResponse response =
                workspaceSearchService.search(
                        "  ReLeAsE  "
                );

        assertThat(response.getQuery())
                .isEqualTo("release");
        assertThat(response.getBoards())
                .singleElement()
                .satisfies(result -> {
                    assertThat(result.getBoardId())
                            .isEqualTo(10L);
                    assertThat(result.getBoardName())
                            .isEqualTo("Release Planning");
                    assertThat(result.getOwnerDisplayName())
                            .isEqualTo("Workspace Owner");
                });
        assertThat(response.getColumns())
                .singleElement()
                .satisfies(result -> {
                    assertThat(result.getColumnId())
                            .isEqualTo(20L);
                    assertThat(result.getBoardId())
                            .isEqualTo(10L);
                    assertThat(result.getBoardName())
                            .isEqualTo("Release Planning");
                });
        assertThat(response.getTasks())
                .singleElement()
                .satisfies(result -> {
                    assertThat(result.getTaskId())
                            .isEqualTo(30L);
                    assertThat(result.getColumnId())
                            .isEqualTo(20L);
                    assertThat(result.getColumnName())
                            .isEqualTo("Release Review");
                    assertThat(result.getBoardId())
                            .isEqualTo(10L);
                });

        verify(currentUserService)
                .requireCurrentUserId();
        verify(boardRepository)
                .searchAccessibleBoards(
                        USER_ACCOUNT_ID,
                        "release",
                        FIRST_FIVE
                );
        verify(boardColumnRepository)
                .searchAccessibleColumns(
                        USER_ACCOUNT_ID,
                        "release",
                        FIRST_FIVE
                );
        verify(taskRepository)
                .searchAccessibleTasks(
                        USER_ACCOUNT_ID,
                        "release",
                        FIRST_FIVE
                );
    }

    @Test
    void searchShouldReturnImmutableEmptyGroupsWhenNothingMatches() {
        when(currentUserService.requireCurrentUserId())
                .thenReturn(USER_ACCOUNT_ID);
        when(boardRepository.searchAccessibleBoards(
                USER_ACCOUNT_ID,
                "missing",
                FIRST_FIVE
        )).thenReturn(List.of());
        when(boardColumnRepository.searchAccessibleColumns(
                USER_ACCOUNT_ID,
                "missing",
                FIRST_FIVE
        )).thenReturn(List.of());
        when(taskRepository.searchAccessibleTasks(
                USER_ACCOUNT_ID,
                "missing",
                FIRST_FIVE
        )).thenReturn(List.of());

        WorkspaceSearchResponse response =
                workspaceSearchService.search("missing");

        assertThat(response.getQuery())
                .isEqualTo("missing");
        assertThat(response.getBoards()).isEmpty();
        assertThat(response.getColumns()).isEmpty();
        assertThat(response.getTasks()).isEmpty();
        assertThatThrownByAddingTo(response.getBoards());
    }

    private void assertThatThrownByAddingTo(List<?> values) {
        assertThat(values).isUnmodifiable();
    }
}
