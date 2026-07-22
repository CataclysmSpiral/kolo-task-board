package io.github.cataclysmspiral.engineeringboard.demo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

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

@ExtendWith(MockitoExtension.class)
class DemoDataSeederTest {

    @Mock
    private UserAccountRepository userAccountRepository;

    @Mock
    private BoardRepository boardRepository;

    @Mock
    private BoardColumnRepository boardColumnRepository;

    @Mock
    private TaskRepository taskRepository;

    @Mock
    private BoardMemberRepository boardMemberRepository;

    @Mock
    private ActivityEventRepository activityEventRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    private DemoDataSeeder seeder;

    @BeforeEach
    void setUp() {
        seeder = new DemoDataSeeder(
                userAccountRepository,
                boardRepository,
                boardColumnRepository,
                taskRepository,
                boardMemberRepository,
                activityEventRepository,
                passwordEncoder
        );
    }

    @Test
    void shouldCreateTheCompleteDemoDataset() {
        when(userAccountRepository.findByEmail(
                DemoDataSeeder.OWNER_EMAIL
        )).thenReturn(Optional.empty());

        when(userAccountRepository.findByEmail(
                DemoDataSeeder.COLLABORATOR_EMAIL
        )).thenReturn(Optional.empty());

        when(passwordEncoder.encode(
                DemoDataSeeder.DEMO_PASSWORD
        )).thenReturn("encoded-demo-password");

        configurePersistence();

        seeder.run(null);

        ArgumentCaptor<UserAccount> accountCaptor =
                ArgumentCaptor.forClass(UserAccount.class);
        verify(userAccountRepository, times(2))
                .save(accountCaptor.capture());

        List<UserAccount> accounts =
                accountCaptor.getAllValues();

        assertThat(accounts)
                .extracting(UserAccount::getDisplayName)
                .containsExactly(
                        "Demo Owner",
                        "Demo Collaborator"
                );

        assertThat(accounts)
                .extracting(UserAccount::getEmail)
                .containsExactly(
                        DemoDataSeeder.OWNER_EMAIL,
                        DemoDataSeeder.COLLABORATOR_EMAIL
                );

        assertThat(accounts)
                .extracting(UserAccount::getPasswordHash)
                .containsOnly("encoded-demo-password");

        verify(passwordEncoder, times(2))
                .encode(DemoDataSeeder.DEMO_PASSWORD);
        verify(boardRepository, times(2))
                .save(any(Board.class));
        verify(boardColumnRepository, times(6))
                .save(any(BoardColumn.class));
        verify(taskRepository, times(11))
                .save(any(Task.class));
        verify(boardMemberRepository)
                .save(any(BoardMember.class));
        verify(activityEventRepository, times(5))
                .save(any(ActivityEvent.class));
    }

    @Test
    void shouldPreserveDataWhenBothAccountsExist() {
        when(userAccountRepository.findByEmail(
                DemoDataSeeder.OWNER_EMAIL
        )).thenReturn(Optional.of(account(
                "Demo Owner",
                DemoDataSeeder.OWNER_EMAIL
        )));

        when(userAccountRepository.findByEmail(
                DemoDataSeeder.COLLABORATOR_EMAIL
        )).thenReturn(Optional.of(account(
                "Demo Collaborator",
                DemoDataSeeder.COLLABORATOR_EMAIL
        )));

        seeder.run(null);

        verify(userAccountRepository, never())
                .save(any(UserAccount.class));

        verifyNoInteractions(
                boardRepository,
                boardColumnRepository,
                taskRepository,
                boardMemberRepository,
                activityEventRepository,
                passwordEncoder
        );
    }

    @Test
    void shouldRejectPartialInitialization() {
        when(userAccountRepository.findByEmail(
                DemoDataSeeder.OWNER_EMAIL
        )).thenReturn(Optional.of(account(
                "Demo Owner",
                DemoDataSeeder.OWNER_EMAIL
        )));

        when(userAccountRepository.findByEmail(
                DemoDataSeeder.COLLABORATOR_EMAIL
        )).thenReturn(Optional.empty());

        assertThatThrownBy(() -> seeder.run(null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining(
                        "Kolo demo data is only partially initialized"
                );

        verify(userAccountRepository, never())
                .save(any(UserAccount.class));

        verifyNoInteractions(
                boardRepository,
                boardColumnRepository,
                taskRepository,
                boardMemberRepository,
                activityEventRepository,
                passwordEncoder
        );
    }

    private void configurePersistence() {
        AtomicLong ids = new AtomicLong(100);

        when(userAccountRepository.save(any(UserAccount.class)))
                .thenAnswer(invocation -> persist(
                        invocation.getArgument(0),
                        ids
                ));

        when(boardRepository.save(any(Board.class)))
                .thenAnswer(invocation -> persist(
                        invocation.getArgument(0),
                        ids
                ));

        when(boardColumnRepository.save(any(BoardColumn.class)))
                .thenAnswer(invocation -> persist(
                        invocation.getArgument(0),
                        ids
                ));

        when(taskRepository.save(any(Task.class)))
                .thenAnswer(invocation -> persist(
                        invocation.getArgument(0),
                        ids
                ));

        when(boardMemberRepository.save(any(BoardMember.class)))
                .thenAnswer(invocation -> persist(
                        invocation.getArgument(0),
                        ids
                ));

        when(activityEventRepository.save(any(ActivityEvent.class)))
                .thenAnswer(invocation -> persist(
                        invocation.getArgument(0),
                        ids
                ));
    }

    private UserAccount account(
            String displayName,
            String email
    ) {
        return new UserAccount(
                displayName,
                email,
                "existing-password-hash"
        );
    }

    private <T> T persist(
            T entity,
            AtomicLong ids
    ) {
        ReflectionTestUtils.setField(
                entity,
                "id",
                ids.incrementAndGet()
        );

        return entity;
    }
}
