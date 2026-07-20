package io.github.cataclysmspiral.engineeringboard.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Instant;

import io.github.cataclysmspiral.engineeringboard.dto.UserAccountResponse;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;
import io.github.cataclysmspiral.engineeringboard.repository.UserAccountRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

/**
 * UserAccountServiceTest verifies authenticated display-name updates without
 * loading the complete application context.
 */
@ExtendWith(MockitoExtension.class)
class UserAccountServiceTest {

    @Mock
    private CurrentUserService currentUserService;

    @Mock
    private UserAccountRepository userAccountRepository;

    @InjectMocks
    private UserAccountService userAccountService;

    @Test
    void updateDisplayNameShouldTrimAndPersistGenuineChange() {
        UserAccount currentUser =
                createUserAccount("Portfolio Student");

        when(currentUserService.requireCurrentUser())
                .thenReturn(currentUser);
        when(userAccountRepository.save(currentUser))
                .thenReturn(currentUser);

        UserAccountResponse response =
                userAccountService.updateDisplayName(
                        "  Saife  "
                );

        assertThat(currentUser.getDisplayName())
                .isEqualTo("Saife");
        assertThat(response.getId()).isEqualTo(20L);
        assertThat(response.getDisplayName())
                .isEqualTo("Saife");
        assertThat(response.getEmail())
                .isEqualTo("student@example.com");
        assertThat(response.getCreatedAt())
                .isEqualTo(
                        Instant.parse(
                                "2026-07-20T10:00:00Z"
                        )
                );
        assertThat(response.getUpdatedAt())
                .isEqualTo(
                        Instant.parse(
                                "2026-07-20T10:00:00Z"
                        )
                );

        verify(currentUserService)
                .requireCurrentUser();
        verify(userAccountRepository)
                .save(currentUser);
    }

    @Test
    void updateDisplayNameShouldAvoidWriteWhenNormalizedNameIsUnchanged() {
        UserAccount currentUser =
                createUserAccount("Portfolio Student");

        when(currentUserService.requireCurrentUser())
                .thenReturn(currentUser);

        UserAccountResponse response =
                userAccountService.updateDisplayName(
                        "  Portfolio Student  "
                );

        assertThat(currentUser.getDisplayName())
                .isEqualTo("Portfolio Student");
        assertThat(response.getId()).isEqualTo(20L);
        assertThat(response.getDisplayName())
                .isEqualTo("Portfolio Student");
        assertThat(response.getEmail())
                .isEqualTo("student@example.com");
        assertThat(response.getUpdatedAt())
                .isEqualTo(
                        Instant.parse(
                                "2026-07-20T10:00:00Z"
                        )
                );

        verify(currentUserService)
                .requireCurrentUser();
        verifyNoInteractions(userAccountRepository);
    }

    private UserAccount createUserAccount(
            String displayName
    ) {
        UserAccount userAccount = new UserAccount(
                displayName,
                "student@example.com",
                "hashed-password"
        );

        ReflectionTestUtils.setField(
                userAccount,
                "id",
                20L
        );
        ReflectionTestUtils.setField(
                userAccount,
                "createdAt",
                Instant.parse(
                        "2026-07-20T10:00:00Z"
                )
        );
        ReflectionTestUtils.setField(
                userAccount,
                "updatedAt",
                Instant.parse(
                        "2026-07-20T10:00:00Z"
                )
        );

        return userAccount;
    }
}
