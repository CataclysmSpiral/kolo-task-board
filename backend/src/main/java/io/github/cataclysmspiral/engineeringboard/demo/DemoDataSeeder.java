package io.github.cataclysmspiral.engineeringboard.demo;

import java.util.Optional;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import io.github.cataclysmspiral.engineeringboard.model.ActivityEvent;
import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;
import io.github.cataclysmspiral.engineeringboard.model.BoardMember;
import io.github.cataclysmspiral.engineeringboard.model.Task;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.ActivityEventRepository;
import io.github.cataclysmspiral.engineeringboard.repository.BoardColumnRepository;
import io.github.cataclysmspiral.engineeringboard.repository.BoardMemberRepository;
import io.github.cataclysmspiral.engineeringboard.repository.BoardRepository;
import io.github.cataclysmspiral.engineeringboard.repository.TaskRepository;
import io.github.cataclysmspiral.engineeringboard.repository.UserAccountRepository;

/**
 * Creates deterministic demonstration accounts and collaboration data when
 * Kolo runs with the {@code demo} Spring profile.
 *
 * <p>The seeder uses repositories rather than request-oriented services.
 * Normal application services require an authenticated security context and
 * broadcast real-time events, neither of which represents application
 * startup.</p>
 *
 * <p>Ordinary restarts preserve existing demo data. A partially initialized
 * pair of demo accounts fails startup rather than silently producing an
 * inconsistent environment.</p>
 */
@Component
@Profile("demo")
public class DemoDataSeeder implements ApplicationRunner {

    public static final String OWNER_EMAIL = "owner@kolo.local";
    public static final String COLLABORATOR_EMAIL =
            "collaborator@kolo.local";
    public static final String DEMO_PASSWORD = "KoloDemo123!";

    private final UserAccountRepository userAccountRepository;
    private final BoardRepository boardRepository;
    private final BoardColumnRepository boardColumnRepository;
    private final TaskRepository taskRepository;
    private final BoardMemberRepository boardMemberRepository;
    private final ActivityEventRepository activityEventRepository;
    private final PasswordEncoder passwordEncoder;

    public DemoDataSeeder(
            UserAccountRepository userAccountRepository,
            BoardRepository boardRepository,
            BoardColumnRepository boardColumnRepository,
            TaskRepository taskRepository,
            BoardMemberRepository boardMemberRepository,
            ActivityEventRepository activityEventRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userAccountRepository = userAccountRepository;
        this.boardRepository = boardRepository;
        this.boardColumnRepository = boardColumnRepository;
        this.taskRepository = taskRepository;
        this.boardMemberRepository = boardMemberRepository;
        this.activityEventRepository = activityEventRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments arguments) {
        Optional<UserAccount> existingOwner =
                userAccountRepository.findByEmail(OWNER_EMAIL);
        Optional<UserAccount> existingCollaborator =
                userAccountRepository.findByEmail(COLLABORATOR_EMAIL);

        if (existingOwner.isPresent() && existingCollaborator.isPresent()) {
            return;
        }

        if (existingOwner.isPresent() || existingCollaborator.isPresent()) {
            throw new IllegalStateException(
                    "Kolo demo data is only partially initialized. "
                            + "Remove both demo accounts or reset the Docker "
                            + "database volume before restarting with the "
                            + "demo profile."
            );
        }

        UserAccount owner = createAccount(
                "Demo Owner",
                OWNER_EMAIL
        );
        UserAccount collaborator = createAccount(
                "Demo Collaborator",
                COLLABORATOR_EMAIL
        );

        Board sharedBoard = createBoard(
                owner,
                "Kolo Release Workspace",
                "Coordinate the final engineering, verification, and "
                        + "documentation work for the Kolo portfolio release"
        );

        Board privateBoard = createBoard(
                owner,
                "Owner Planning Notes",
                "Private planning items visible only to the workspace owner"
        );

        BoardMember membership = boardMemberRepository.save(
                new BoardMember(sharedBoard, collaborator)
        );

        BoardColumn backlog = createColumn(
                sharedBoard,
                "Backlog",
                0
        );
        BoardColumn inProgress = createColumn(
                sharedBoard,
                "In Progress",
                1
        );
        BoardColumn review = createColumn(
                sharedBoard,
                "Review",
                2
        );
        BoardColumn done = createColumn(
                sharedBoard,
                "Done",
                3
        );

        createTask(
                backlog,
                "Prepare evaluator walkthrough",
                "Document the fastest path for reviewing authentication, "
                        + "collaboration, activity, and workspace search",
                0
        );
        createTask(
                backlog,
                "Verify clean Docker startup",
                "Confirm the complete environment starts from a fresh clone "
                        + "with one command",
                1
        );

        createTask(
                inProgress,
                "Document real-time collaboration",
                "Explain how participant-targeted WebSocket updates keep "
                        + "shared boards synchronized",
                0
        );
        createTask(
                inProgress,
                "Review responsive workspace",
                "Validate the board workspace across desktop, tablet, "
                        + "and mobile layouts",
                1
        );

        Task orderingTask = createTask(
                review,
                "Validate task ordering",
                "Confirm same-column ordering and cross-column movement "
                        + "preserve contiguous positions",
                0
        );
        createTask(
                review,
                "Polish project documentation",
                "Align architecture, setup, testing, and known-limitations "
                        + "documentation",
                1
        );

        Task authenticationTask = createTask(
                done,
                "Redesign authentication experience",
                "Deliver the responsive Login and Registration flow with "
                        + "permanent Kolo branding",
                0
        );
        createTask(
                done,
                "Add workspace search",
                "Provide keyboard-accessible search across boards, columns, "
                        + "tasks, and collaborators",
                1
        );
        createTask(
                done,
                "Add account profile updates",
                "Allow authenticated users to update the display name shown "
                        + "across the workspace",
                2
        );

        BoardColumn ideas = createColumn(
                privateBoard,
                "Ideas",
                0
        );
        BoardColumn releaseChecklist = createColumn(
                privateBoard,
                "Release Checklist",
                1
        );

        createTask(
                ideas,
                "Collect future workspace ideas",
                "Capture possible improvements without exposing private "
                        + "owner planning to collaborators",
                0
        );
        createTask(
                releaseChecklist,
                "Review repository presentation",
                "Confirm screenshots, architecture diagrams, and startup "
                        + "instructions are ready for visitors",
                0
        );

        createActivity(
                owner,
                "BOARD_CREATED",
                "Board \"Kolo Release Workspace\" was created.",
                sharedBoard,
                null,
                null
        );

        createActivity(
                owner,
                "MEMBER_ADDED",
                "Demo Owner added Demo Collaborator to board "
                        + "Kolo Release Workspace.",
                sharedBoard,
                null,
                null
        );

        createActivity(
                collaborator,
                "TASK_CREATED",
                "Task \"Validate task ordering\" was created in column "
                        + "\"Review\".",
                sharedBoard,
                review,
                orderingTask
        );

        createActivity(
                owner,
                "TASK_CREATED",
                "Task \"Redesign authentication experience\" was created "
                        + "in column \"Done\".",
                sharedBoard,
                done,
                authenticationTask
        );

        createActivity(
                owner,
                "BOARD_CREATED",
                "Board \"Owner Planning Notes\" was created.",
                privateBoard,
                null,
                null
        );

        if (membership.getId() == null) {
            throw new IllegalStateException(
                    "The demonstration membership was not persisted"
            );
        }
    }

    private UserAccount createAccount(
            String displayName,
            String email
    ) {
        return userAccountRepository.save(
                new UserAccount(
                        displayName,
                        email,
                        passwordEncoder.encode(DEMO_PASSWORD)
                )
        );
    }

    private Board createBoard(
            UserAccount owner,
            String name,
            String description
    ) {
        return boardRepository.save(
                new Board(owner, name, description)
        );
    }

    private BoardColumn createColumn(
            Board board,
            String name,
            int position
    ) {
        return boardColumnRepository.save(
                new BoardColumn(board, name, position)
        );
    }

    private Task createTask(
            BoardColumn column,
            String title,
            String description,
            int position
    ) {
        return taskRepository.save(
                new Task(
                        column,
                        title,
                        description,
                        position
                )
        );
    }

    private ActivityEvent createActivity(
            UserAccount actor,
            String eventType,
            String message,
            Board board,
            BoardColumn column,
            Task task
    ) {
        return activityEventRepository.save(
                new ActivityEvent(
                        actor,
                        eventType,
                        message,
                        board.getId(),
                        column == null ? null : column.getId(),
                        task == null ? null : task.getId()
                )
        );
    }
}
