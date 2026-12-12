package io.github.cataclysmspiral.engineeringboard.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.cataclysmspiral.engineeringboard.dto.WorkspaceSummaryResponse;
import io.github.cataclysmspiral.engineeringboard.repository.BoardColumnRepository;
import io.github.cataclysmspiral.engineeringboard.repository.BoardRepository;
import io.github.cataclysmspiral.engineeringboard.repository.TaskRepository;

/**
 * WorkspaceSummaryService counts the boards, columns, and tasks that the
 * authenticated user can access.
 *
 * Authorization stays inside the repository queries, using the same owner or
 * member rule as workspace search, so unrelated resources are never counted.
 */
@Service
public class WorkspaceSummaryService {

    private final CurrentUserService currentUserService;
    private final BoardRepository boardRepository;
    private final BoardColumnRepository boardColumnRepository;
    private final TaskRepository taskRepository;

    public WorkspaceSummaryService(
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
     * Returns the accessible board, column, and task totals.
     *
     * @return workspace totals for the authenticated user
     */
    @Transactional(readOnly = true)
    public WorkspaceSummaryResponse getSummary() {
        Long userAccountId =
                currentUserService.requireCurrentUserId();

        return new WorkspaceSummaryResponse(
                boardRepository.countAccessibleBoards(userAccountId),
                boardColumnRepository.countAccessibleColumns(userAccountId),
                taskRepository.countAccessibleTasks(userAccountId)
        );
    }
}
