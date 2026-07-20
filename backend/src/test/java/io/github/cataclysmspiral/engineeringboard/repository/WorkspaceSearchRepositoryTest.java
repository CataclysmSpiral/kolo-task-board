package io.github.cataclysmspiral.engineeringboard.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;

import io.github.cataclysmspiral.engineeringboard.dto.BoardSearchResult;
import io.github.cataclysmspiral.engineeringboard.dto.ColumnSearchResult;
import io.github.cataclysmspiral.engineeringboard.dto.TaskSearchResult;
import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;
import io.github.cataclysmspiral.engineeringboard.model.BoardMember;
import io.github.cataclysmspiral.engineeringboard.model.Task;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import jakarta.persistence.EntityManager;

/**
 * WorkspaceSearchRepositoryTest verifies that workspace search queries apply
 * owner-or-member authorization before returning matching entities.
 */
@SpringBootTest
@Transactional
class WorkspaceSearchRepositoryTest {

    private static final PageRequest FIRST_FIVE =
            PageRequest.of(0, 5);

    @Autowired
    private BoardRepository boardRepository;

    @Autowired
    private BoardColumnRepository boardColumnRepository;

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private BoardMemberRepository boardMemberRepository;

    @Autowired
    private UserAccountRepository userAccountRepository;

    @Autowired
    private EntityManager entityManager;

    @Test
    void searchShouldIncludeOwnedAndSharedMatchesButExcludeUnrelatedData() {
        UserAccount currentUser = saveUser(
                "Search User",
                "workspace-search-user@example.com"
        );
        UserAccount sharedOwner = saveUser(
                "Shared Search Owner",
                "workspace-search-owner@example.com"
        );
        UserAccount unrelatedOwner = saveUser(
                "Unrelated Search Owner",
                "workspace-search-unrelated@example.com"
        );

        Board ownedBoard = saveBoard(
                currentUser,
                "Release Planning",
                "Coordinate the owned release"
        );
        Board sharedBoard = saveBoard(
                sharedOwner,
                "Release Delivery",
                "Coordinate a shared release"
        );
        Board unrelatedBoard = saveBoard(
                unrelatedOwner,
                "Release Secrets",
                "Inaccessible release data"
        );

        boardMemberRepository.save(
                new BoardMember(sharedBoard, currentUser)
        );

        BoardColumn ownedColumn = saveColumn(
                ownedBoard,
                "Release Review"
        );
        BoardColumn sharedColumn = saveColumn(
                sharedBoard,
                "Release Verification"
        );
        BoardColumn unrelatedColumn = saveColumn(
                unrelatedBoard,
                "Release Confidential"
        );

        Task ownedTask = saveTask(
                ownedColumn,
                "Prepare release notes",
                "Summarize completed release work"
        );
        Task sharedTask = saveTask(
                sharedColumn,
                "Verify release candidate",
                "Run the shared release checks"
        );
        Task unrelatedTask = saveTask(
                unrelatedColumn,
                "Hide release credentials",
                "Unrelated confidential release work"
        );

        Long currentUserId = currentUser.getId();
        Long ownedBoardId = ownedBoard.getId();
        Long sharedBoardId = sharedBoard.getId();
        Long unrelatedBoardId = unrelatedBoard.getId();
        Long ownedColumnId = ownedColumn.getId();
        Long sharedColumnId = sharedColumn.getId();
        Long unrelatedColumnId = unrelatedColumn.getId();
        Long ownedTaskId = ownedTask.getId();
        Long sharedTaskId = sharedTask.getId();
        Long unrelatedTaskId = unrelatedTask.getId();

        entityManager.flush();
        entityManager.clear();

        List<Board> boards =
                boardRepository.searchAccessibleBoards(
                        currentUserId,
                        "release",
                        FIRST_FIVE
                );
        List<BoardColumn> columns =
                boardColumnRepository.searchAccessibleColumns(
                        currentUserId,
                        "release",
                        FIRST_FIVE
                );
        List<Task> tasks =
                taskRepository.searchAccessibleTasks(
                        currentUserId,
                        "release",
                        FIRST_FIVE
                );

        assertThat(boards)
                .extracting(Board::getId)
                .containsExactlyInAnyOrder(
                        ownedBoardId,
                        sharedBoardId
                )
                .doesNotContain(unrelatedBoardId);

        assertThat(columns)
                .extracting(BoardColumn::getId)
                .containsExactlyInAnyOrder(
                        ownedColumnId,
                        sharedColumnId
                )
                .doesNotContain(unrelatedColumnId);

        assertThat(tasks)
                .extracting(Task::getId)
                .containsExactlyInAnyOrder(
                        ownedTaskId,
                        sharedTaskId
                )
                .doesNotContain(unrelatedTaskId);

        entityManager.clear();

        assertThat(
                boards.stream()
                        .map(BoardSearchResult::fromEntity)
                        .map(BoardSearchResult::getBoardName)
        ).containsExactlyInAnyOrder(
                "Release Planning",
                "Release Delivery"
        );

        assertThat(
                columns.stream()
                        .map(ColumnSearchResult::fromEntity)
                        .map(ColumnSearchResult::getBoardName)
        ).containsExactlyInAnyOrder(
                "Release Planning",
                "Release Delivery"
        );

        assertThat(
                tasks.stream()
                        .map(TaskSearchResult::fromEntity)
                        .map(TaskSearchResult::getColumnName)
        ).containsExactlyInAnyOrder(
                "Release Review",
                "Release Verification"
        );
    }

    @Test
    void searchShouldMatchDescriptionsCaseInsensitivelyAndHandleNullValues() {
        UserAccount currentUser = saveUser(
                "Description Search User",
                "description-search-user@example.com"
        );

        Board describedBoard = saveBoard(
                currentUser,
                "Delivery Planning",
                "Production DEPLOYMENT coordination"
        );
        Board nullDescriptionBoard = saveBoard(
                currentUser,
                "Deployment Archive",
                null
        );

        BoardColumn column = saveColumn(
                describedBoard,
                "Production Readiness"
        );

        Task describedTask = saveTask(
                column,
                "Review infrastructure",
                "Complete the DePloYmEnT checklist"
        );
        Task nullDescriptionTask = saveTask(
                column,
                "Deployment approval",
                null
        );

        Long currentUserId = currentUser.getId();
        Long describedBoardId = describedBoard.getId();
        Long nullDescriptionBoardId = nullDescriptionBoard.getId();
        Long describedTaskId = describedTask.getId();
        Long nullDescriptionTaskId = nullDescriptionTask.getId();

        entityManager.flush();
        entityManager.clear();

        assertThat(
                boardRepository.searchAccessibleBoards(
                        currentUserId,
                        "deployment",
                        FIRST_FIVE
                )
        )
                .extracting(Board::getId)
                .containsExactlyInAnyOrder(
                        describedBoardId,
                        nullDescriptionBoardId
                );

        assertThat(
                taskRepository.searchAccessibleTasks(
                        currentUserId,
                        "deployment",
                        FIRST_FIVE
                )
        )
                .extracting(Task::getId)
                .containsExactlyInAnyOrder(
                        describedTaskId,
                        nullDescriptionTaskId
                );
    }

    @Test
    void searchShouldRespectTheRequestedResultLimit() {
        UserAccount currentUser = saveUser(
                "Limited Search User",
                "limited-search-user@example.com"
        );

        for (int index = 1; index <= 6; index++) {
            Board board = saveBoard(
                    currentUser,
                    "Limited Match " + index,
                    null
            );
            BoardColumn column = saveColumn(
                    board,
                    "Limited Column " + index
            );

            saveTask(
                    column,
                    "Limited Task " + index,
                    null
            );
        }

        Long currentUserId = currentUser.getId();

        entityManager.flush();
        entityManager.clear();

        assertThat(
                boardRepository.searchAccessibleBoards(
                        currentUserId,
                        "limited",
                        FIRST_FIVE
                )
        ).hasSize(5);

        assertThat(
                boardColumnRepository.searchAccessibleColumns(
                        currentUserId,
                        "limited",
                        FIRST_FIVE
                )
        ).hasSize(5);

        assertThat(
                taskRepository.searchAccessibleTasks(
                        currentUserId,
                        "limited",
                        FIRST_FIVE
                )
        ).hasSize(5);
    }

    private UserAccount saveUser(
            String displayName,
            String email
    ) {
        return userAccountRepository.save(
                new UserAccount(
                        displayName,
                        email,
                        "hashed-password"
                )
        );
    }

    private Board saveBoard(
            UserAccount owner,
            String name,
            String description
    ) {
        return boardRepository.save(
                new Board(
                        owner,
                        name,
                        description
                )
        );
    }

    private BoardColumn saveColumn(
            Board board,
            String name
    ) {
        return boardColumnRepository.save(
                new BoardColumn(
                        board,
                        name,
                        0
                )
        );
    }

    private Task saveTask(
            BoardColumn column,
            String title,
            String description
    ) {
        return taskRepository.save(
                new Task(
                        column,
                        title,
                        description,
                        0
                )
        );
    }
}
