package io.github.cataclysmspiral.engineeringboard.repository;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;
import io.github.cataclysmspiral.engineeringboard.model.BoardMember;
import io.github.cataclysmspiral.engineeringboard.model.Task;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import jakarta.persistence.EntityManager;

/**
 * WorkspaceSummaryRepositoryTest verifies that the workspace total queries
 * apply the same owner-or-member authorization as workspace search.
 */
@SpringBootTest
@Transactional
class WorkspaceSummaryRepositoryTest {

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
    void totalsShouldCountOwnedAndSharedDataButExcludeUnrelatedData() {
        UserAccount currentUser = saveUser(
                "Summary User",
                "workspace-summary-user@example.com"
        );
        UserAccount sharedOwner = saveUser(
                "Summary Shared Owner",
                "workspace-summary-owner@example.com"
        );
        UserAccount otherMember = saveUser(
                "Summary Other Member",
                "workspace-summary-member@example.com"
        );
        UserAccount unrelatedOwner = saveUser(
                "Summary Unrelated Owner",
                "workspace-summary-unrelated@example.com"
        );
        UserAccount emptyUser = saveUser(
                "Summary Empty User",
                "workspace-summary-empty@example.com"
        );

        // Owned board: 2 columns, 3 tasks.
        Board ownedBoard = saveBoard(currentUser, "Owned Board");
        BoardColumn ownedTodo = saveColumn(ownedBoard, "To do", 0);
        BoardColumn ownedDone = saveColumn(ownedBoard, "Done", 1);
        saveTask(ownedTodo, "Owned task 1", 0);
        saveTask(ownedTodo, "Owned task 2", 1);
        saveTask(ownedDone, "Owned task 3", 0);

        // Shared board: 1 column, 2 tasks, 2 members.
        Board sharedBoard = saveBoard(sharedOwner, "Shared Board");
        BoardColumn sharedColumn = saveColumn(sharedBoard, "Review", 0);
        saveTask(sharedColumn, "Shared task 1", 0);
        saveTask(sharedColumn, "Shared task 2", 1);
        boardMemberRepository.save(new BoardMember(sharedBoard, currentUser));
        boardMemberRepository.save(new BoardMember(sharedBoard, otherMember));

        // Unrelated board: 3 columns, 4 tasks, no access for currentUser.
        Board unrelatedBoard = saveBoard(unrelatedOwner, "Unrelated Board");
        BoardColumn unrelatedA = saveColumn(unrelatedBoard, "A", 0);
        BoardColumn unrelatedB = saveColumn(unrelatedBoard, "B", 1);
        saveColumn(unrelatedBoard, "C", 2);
        saveTask(unrelatedA, "Unrelated task 1", 0);
        saveTask(unrelatedA, "Unrelated task 2", 1);
        saveTask(unrelatedB, "Unrelated task 3", 0);
        saveTask(unrelatedB, "Unrelated task 4", 1);

        Long currentUserId = currentUser.getId();
        Long sharedOwnerId = sharedOwner.getId();
        Long otherMemberId = otherMember.getId();
        Long unrelatedOwnerId = unrelatedOwner.getId();
        Long emptyUserId = emptyUser.getId();

        entityManager.flush();
        entityManager.clear();

        // Owned (2 columns, 3 tasks) plus shared (1 column, 2 tasks).
        assertTotals(currentUserId, 2, 3, 5);

        // The shared board has two members, yet its owner counts it once.
        assertTotals(sharedOwnerId, 1, 1, 2);

        // A second member sees only the shared board.
        assertTotals(otherMemberId, 1, 1, 2);

        // Unrelated data is counted only for its own owner.
        assertTotals(unrelatedOwnerId, 1, 3, 4);

        // A user without any boards sees zero totals.
        assertTotals(emptyUserId, 0, 0, 0);
    }

    private void assertTotals(
            Long userAccountId,
            long boards,
            long columns,
            long tasks
    ) {
        assertThat(boardRepository.countAccessibleBoards(userAccountId))
                .as("boards for user %d", userAccountId)
                .isEqualTo(boards);
        assertThat(
                boardColumnRepository.countAccessibleColumns(userAccountId)
        )
                .as("columns for user %d", userAccountId)
                .isEqualTo(columns);
        assertThat(taskRepository.countAccessibleTasks(userAccountId))
                .as("tasks for user %d", userAccountId)
                .isEqualTo(tasks);
    }

    private UserAccount saveUser(String displayName, String email) {
        return userAccountRepository.save(
                new UserAccount(displayName, email, "hashed-password")
        );
    }

    private Board saveBoard(UserAccount owner, String name) {
        return boardRepository.save(new Board(owner, name, null));
    }

    private BoardColumn saveColumn(Board board, String name, int position) {
        return boardColumnRepository.save(
                new BoardColumn(board, name, position)
        );
    }

    private Task saveTask(BoardColumn column, String title, int position) {
        return taskRepository.save(
                new Task(column, title, null, position)
        );
    }
}
