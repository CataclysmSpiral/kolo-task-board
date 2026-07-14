package io.github.cataclysmspiral.engineeringboard.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import io.github.cataclysmspiral.engineeringboard.model.ActivityEvent;
import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import jakarta.persistence.EntityManager;

/**
 * Verifies that activity-history queries fetch the actor data required after
 * the persistence context has been cleared.
 */
@SpringBootTest
@Transactional
class ActivityEventRepositoryTest {

    @Autowired
    private ActivityEventRepository activityEventRepository;

    @Autowired
    private UserAccountRepository userAccountRepository;

    @Autowired
    private BoardRepository boardRepository;

    @Autowired
    private EntityManager entityManager;

    /**
     * Verifies that board-specific activity retains a readable actor after the
     * returned event has been detached.
     */
    @Test
    void boardActivityShouldFetchActorBeforeDetachment() {
        TestData testData = persistActivityEvent();

        List<ActivityEvent> events =
                activityEventRepository
                        .findByBoardIdOrderByCreatedAtDesc(
                                testData.boardId()
                        );

        assertThat(events).hasSize(1);

        ActivityEvent event = events.getFirst();

        entityManager.clear();

        assertActorRemainsReadable(
                event,
                testData.actorId(),
                testData.actorDisplayName()
        );
    }

    /**
     * Verifies that accessible activity retains a readable actor after the
     * returned event has been detached.
     */
    @Test
    void accessibleActivityShouldFetchActorBeforeDetachment() {
        TestData testData = persistActivityEvent();

        List<ActivityEvent> events =
                activityEventRepository
                        .findAccessibleEventsByUserAccountId(
                                testData.actorId()
                        );

        assertThat(events).hasSize(1);

        ActivityEvent event = events.getFirst();

        entityManager.clear();

        assertActorRemainsReadable(
                event,
                testData.actorId(),
                testData.actorDisplayName()
        );
    }

    private TestData persistActivityEvent() {
        UserAccount actor = userAccountRepository.save(
                new UserAccount(
                        "Activity Repository Test User",
                        "activity-repository-test@example.com",
                        "hashed-password"
                )
        );

        Board board = boardRepository.save(
                new Board(
                        actor,
                        "Activity Repository Test Board",
                        "Verifies detached activity actor access"
                )
        );

        activityEventRepository.save(
                new ActivityEvent(
                        actor,
                        "TASK_MOVED",
                        "Task was moved during repository testing.",
                        board.getId(),
                        10L,
                        100L
                )
        );

        entityManager.flush();
        entityManager.clear();

        return new TestData(
                actor.getId(),
                actor.getDisplayName(),
                board.getId()
        );
    }

    private void assertActorRemainsReadable(
            ActivityEvent event,
            Long expectedActorId,
            String expectedDisplayName
    ) {
        assertThatCode(
                () -> {
                    event.getActor().getId();
                    event.getActor().getDisplayName();
                }
        ).doesNotThrowAnyException();

        assertThat(event.getActor().getId())
                .isEqualTo(expectedActorId);
        assertThat(event.getActor().getDisplayName())
                .isEqualTo(expectedDisplayName);
    }

    private record TestData(
            Long actorId,
            String actorDisplayName,
            Long boardId
    ) {
    }
}
