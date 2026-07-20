package io.github.cataclysmspiral.engineeringboard.service;

import java.util.Locale;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.cataclysmspiral.engineeringboard.dto.BoardSearchResult;
import io.github.cataclysmspiral.engineeringboard.dto.ColumnSearchResult;
import io.github.cataclysmspiral.engineeringboard.dto.TaskSearchResult;
import io.github.cataclysmspiral.engineeringboard.dto.WorkspaceSearchResponse;
import io.github.cataclysmspiral.engineeringboard.repository.BoardColumnRepository;
import io.github.cataclysmspiral.engineeringboard.repository.BoardRepository;
import io.github.cataclysmspiral.engineeringboard.repository.TaskRepository;

/**
 * WorkspaceSearchService searches the authenticated user's accessible boards,
 * columns, and tasks.
 *
 * Authorization remains inside the repository queries so unrelated resources
 * never enter the application result set.
 */
@Service
public class WorkspaceSearchService {

    private static final int RESULT_LIMIT_PER_GROUP = 5;
    private static final PageRequest FIRST_RESULT_PAGE =
            PageRequest.of(0, RESULT_LIMIT_PER_GROUP);

    private final CurrentUserService currentUserService;
    private final BoardRepository boardRepository;
    private final BoardColumnRepository boardColumnRepository;
    private final TaskRepository taskRepository;

    public WorkspaceSearchService(
            CurrentUserService currentUserService,
            BoardRepository boardRepository,
            BoardColumnRepository boardColumnRepository,
            TaskRepository taskRepository
    ) {
        this.currentUserService = currentUserService;
        this.boardRepository = boardRepository;
        this.boardColumnRepository = boardColumnRepository;
        this.taskRepository = taskRepository;
    }

    /**
     * Searches accessible workspace content using normalized, case-insensitive
     * text and returns at most five results for each entity group.
     *
     * Request validation at the controller boundary guarantees the submitted
     * query length. Normalization is repeated here so direct service callers
     * receive the same behavior.
     *
     * @param query submitted search text
     * @return grouped accessible search results
     */
    @Transactional(readOnly = true)
    public WorkspaceSearchResponse search(String query) {
        Long userAccountId =
                currentUserService.requireCurrentUserId();
        String normalizedQuery =
                query.trim().toLowerCase(Locale.ROOT);

        return new WorkspaceSearchResponse(
                normalizedQuery,
                boardRepository.searchAccessibleBoards(
                                userAccountId,
                                normalizedQuery,
                                FIRST_RESULT_PAGE
                        )
                        .stream()
                        .map(BoardSearchResult::fromEntity)
                        .toList(),
                boardColumnRepository.searchAccessibleColumns(
                                userAccountId,
                                normalizedQuery,
                                FIRST_RESULT_PAGE
                        )
                        .stream()
                        .map(ColumnSearchResult::fromEntity)
                        .toList(),
                taskRepository.searchAccessibleTasks(
                                userAccountId,
                                normalizedQuery,
                                FIRST_RESULT_PAGE
                        )
                        .stream()
                        .map(TaskSearchResult::fromEntity)
                        .toList()
        );
    }
}
